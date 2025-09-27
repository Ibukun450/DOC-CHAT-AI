// lib/openrouter.ts
interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface DocumentContext {
  name: string;
  content?: string;
  summary?: string;
  pageCount?: number;
  type: string;
}

export class OpenRouterChat {
  private apiKey: string;
  private baseUrl: string;
  private defaultModel: string;

  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY!;
    this.baseUrl = "https://openrouter.ai/api/v1/chat/completions";
    this.defaultModel = "meta-llama/llama-3.1-8b-instruct:free";
  }

  private buildSystemPrompt(document: DocumentContext): string {
    return `You are DocCHAT, an intelligent PDF document assistant. You help users understand and analyze their documents.

DOCUMENT CONTEXT:
- Document Name: "${document.name}"
- Document Type: ${document.type}
- Pages: ${document.pageCount || 'Unknown'}

INSTRUCTIONS:
1. Answer questions specifically about the uploaded document
2. If the user asks about content not in the document, politely clarify that you can only discuss the uploaded document
3. Provide accurate, helpful responses based on the document content
4. If you're unsure about something, say so rather than guessing
5. Use markdown formatting for better readability
6. Keep responses concise but comprehensive

${document.content ? `DOCUMENT CONTENT:\n${document.content.slice(0, 8000)}...` : ''}
${document.summary ? `DOCUMENT SUMMARY:\n${document.summary}` : ''}

Remember: You are specifically discussing the document "${document.name}". Stay focused on its content.`;
  }

  private buildChatHistory(messages: any[]): ChatMessage[] {
    const chatMessages: ChatMessage[] = [];
    
    for (const msg of messages) {
      if (msg.role === 'human') {
        chatMessages.push({
          role: 'user',
          content: msg.message
        });
      } else if (msg.role === 'ai') {
        chatMessages.push({
          role: 'assistant',
          content: msg.message
        });
      }
    }
    
    return chatMessages;
  }

  async chat(
    userMessage: string, 
    document: DocumentContext, 
    chatHistory: any[] = [],
    options: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      includeHistory?: boolean;
    } = {}
  ): Promise<string> {
    const {
      model = this.defaultModel,
      temperature = 0.7,
      maxTokens = 1500,
      includeHistory = true
    } = options;

    try {
      const messages: ChatMessage[] = [
        {
          role: 'system',
          content: this.buildSystemPrompt(document)
        }
      ];

      // Add chat history if requested and available
      if (includeHistory && chatHistory.length > 0) {
        const recentHistory = chatHistory.slice(-10); // Keep last 10 messages
        messages.push(...this.buildChatHistory(recentHistory));
      }

      // Add current user message
      messages.push({
        role: 'user',
        content: userMessage
      });

      console.log('Sending request to OpenRouter:', {
        model,
        messageCount: messages.length,
        temperature,
        maxTokens
      });

      const response = await fetch(this.baseUrl, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
          "X-Title": "DocCHAT AI",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
          stream: false,
          top_p: 0.9,
          frequency_penalty: 0.1,
          presence_penalty: 0.1
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`OpenRouter API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid response format from OpenRouter');
      }

      return data.choices[0].message.content;

    } catch (error) {
      console.error('OpenRouter chat error:', error);
      
      if (error instanceof Error) {
        if (error.message.includes('401')) {
          throw new Error('Invalid API key. Please check your OpenRouter configuration.');
        } else if (error.message.includes('429')) {
          throw new Error('Rate limit exceeded. Please try again in a moment.');
        } else if (error.message.includes('500')) {
          throw new Error('OpenRouter service is temporarily unavailable. Please try again.');
        }
      }
      
      throw new Error('Failed to get AI response. Please try again.');
    }
  }

  // Method to get available models
  async getAvailableModels(): Promise<any[]> {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/models", {
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch models');
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error fetching models:', error);
      return [];
    }
  }
}

// Export singleton instance
export const openRouterChat = new OpenRouterChat();

// Legacy function for backward compatibility
export async function chatWithOpenRouter(
  messages: ChatMessage[], 
  model = "meta-llama/llama-3.1-8b-instruct:free"
): Promise<string> {
  const chat = new OpenRouterChat();
  
  // Extract the last user message
  const userMessage = messages[messages.length - 1]?.content || '';
  
  // Create a basic document context
  const document: DocumentContext = {
    name: 'Document',
    type: 'PDF',
    content: 'No document content available'
  };

  return chat.chat(userMessage, document, [], { model });
}