// actions/askQuestion.ts
"use server";

import { openRouterChat } from "@/lib/openrouter";
import { adminDb } from "@/firebaseAdmin";
import { auth } from "@clerk/nextjs/server";
import { Message } from "@/components/Chat";

export async function askQuestion(id: string, question: string) {
  auth().protect();
  const { userId } = await auth();

  if (!userId) {
    return {
      success: false,
      message: "User not authenticated"
    };
  }

  if (!question.trim()) {
    return {
      success: false,
      message: "Please provide a valid question"
    };
  }

  try {
    console.log(`Processing question for document ${id}: ${question}`);

    // Get document data
    const docRef = adminDb
      .collection("users")
      .doc(userId)
      .collection("files")
      .doc(id);
    
    const doc = await docRef.get();
    
    if (!doc.exists) {
      return {
        success: false,
        message: "Document not found"
      };
    }

    const docData = doc.data();
    
    // Get chat history
    const chatHistorySnapshot = await docRef
      .collection("chat")
      .orderBy("createdAt", "desc")
      .limit(20)
      .get();

    const chatHistory = chatHistorySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    }));

    console.log(`Found ${chatHistory.length} previous messages`);

    // Prepare document context for AI
    const documentContext = {
      name: docData?.name || 'Untitled Document',
      type: docData?.type || 'application/pdf',
      content: docData?.content || '', // This should be populated during upload
      summary: docData?.summary || '',
      pageCount: docData?.pageCount || undefined,
    };

    // Get AI response
    console.log('Getting AI response...');
    const aiResponse = await openRouterChat.chat(
      question,
      documentContext,
      chatHistory.reverse(), // Reverse to get chronological order
      {
        temperature: 0.7,
        maxTokens: 1500,
        includeHistory: true
      }
    );

    console.log('AI response received, saving to database...');

    // Save user message and AI response to chat collection
    const chatCollection = docRef.collection("chat");
    
    // Save user message
    await chatCollection.add({
      role: "human",
      message: question,
      createdAt: new Date(),
    } as Message);

    // Save AI response
    await chatCollection.add({
      role: "ai", 
      message: aiResponse,
      createdAt: new Date(),
    } as Message);

    console.log('Messages saved successfully');

    return {
      success: true,
      message: "Question processed successfully"
    };

  } catch (error) {
    console.error("askQuestion error:", error);
    
    let errorMessage = "Something went wrong while processing your question.";
    
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        errorMessage = "AI service configuration error. Please contact support.";
      } else if (error.message.includes('Rate limit')) {
        errorMessage = "Too many requests. Please wait a moment and try again.";
      } else if (error.message.includes('temporarily unavailable')) {
        errorMessage = "AI service is temporarily unavailable. Please try again later.";
      } else {
        errorMessage = error.message;
      }
    }

    // Save error response to chat for user feedback
    try {
      const docRef = adminDb
        .collection("users")
        .doc(userId)
        .collection("files")
        .doc(id);
        
      await docRef.collection("chat").add({
        role: "ai",
        message: `I apologize, but I encountered an error: ${errorMessage}. Please try rephrasing your question or contact support if the issue persists.`,
        createdAt: new Date(),
      } as Message);
    } catch (saveError) {
      console.error("Failed to save error message:", saveError);
    }

    return {
      success: false,
      message: errorMessage
    };
  }
}