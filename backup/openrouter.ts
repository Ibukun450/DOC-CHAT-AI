// lib/openrouter.ts
export async function chatWithOpenRouter(messages: any[], model = "meta-llama/llama-3.1-8b-instruct:free") {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL,
      "X-Title": "ChatPDF App",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      "model": model,
      "messages": messages,
      "temperature": 0.7,
      "max_tokens": 1000,
      "stream": false
    })
  });

  if (!response.ok) {
    throw new Error(`OpenRouter API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// app/api/chat/route.ts - Replace your existing chat route
import { NextRequest, NextResponse } from "next/server";
import { chatWithOpenRouter } from "@/lib/openrouter";
import { adminDb } from "@/firebaseAdmin";
import { auth } from "@clerk/nextjs/server";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { message, documentId } = await req.json();

    // Get document context from Firestore
    const docRef = adminDb
      .collection("users")
      .doc(userId)
      .collection("files")
      .doc(documentId);
    
    const doc = await docRef.get();
    if (!doc.exists) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const { name, content } = doc.data()!;

    // Prepare messages for OpenRouter
    const messages = [
      {
        role: "system",
        content: `You are a helpful AI assistant that answers questions about PDF documents. 
                 The user has uploaded a document called "${name}". 
                 Here is the content: ${content}`
      },
      {
        role: "user",
        content: message
      }
    ];

    // Get response from OpenRouter
    const aiResponse = await chatWithOpenRouter(messages);

    // Store the conversation in Firestore (optional)
    await docRef.collection("chats").add({
      userMessage: message,
      aiResponse,
      timestamp: new Date()
    });

    return NextResponse.json({ response: aiResponse });

  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json(
      { error: "Failed to process chat message" }, 
      { status: 500 }
    );
  }
}