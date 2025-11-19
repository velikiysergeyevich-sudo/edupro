import axios from 'axios';
import { createClient } from '@supabase/supabase-js';
import { OpenAI } from 'openai';
import { Pinecone } from '@pinecone-database/pinecone';

// Initialize clients
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

let pineconeClient: Pinecone | null = null;
if (process.env.PINECONE_API_KEY) {
  pineconeClient = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY,
  });
}

const supabase = process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY)
  : null;

// Interface definitions
interface AIConfig {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
}

interface ChatContext {
  userId?: string;
  courseId?: string;
  lessonId?: string;
  assignmentId?: string;
  userProgress?: any;
  learningStyle?: 'visual' | 'auditory' | 'kinesthetic' | 'reading';
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
}

interface KnowledgeBaseQuery {
  query: string;
  courseId?: string;
  lessonId?: string;
  topK?: number;
}

interface AICallOptions {
  useLocalModel?: boolean;
  fallbackToCloud?: boolean;
  streamResponse?: boolean;
  includeCitations?: boolean;
  maxRetries?: number;
}

// Enhanced AI Service
class AIService {
  // Call local LLaMA with enhanced features
  async callLlamaLocal(prompt: string, config: AIConfig = {}, context?: ChatContext) {
    try {
      const response = await axios.post(
        `${process.env.OLLAMA_BASE_URL || 'http://localhost:11434'}/api/generate`,
        {
          model: config.model || 'llama3',
          prompt,
          stream: false,
          options: {
            temperature: config.temperature ?? 0.7,
            num_predict: config.maxTokens ?? 1000,
            top_p: config.topP ?? 0.9,
            frequency_penalty: config.frequencyPenalty ?? 0.5,
            presence_penalty: config.presencePenalty ?? 0.5,
          },
          context: this.buildContext(context),
        },
        { 
          timeout: 60000,
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );
      
      return {
        response: response.data.response,
        model: response.data.model,
        total_duration: response.data.total_duration,
        load_duration: response.data.load_duration,
      };
    } catch (error) {
      console.error('LLaMA error:', error);
      throw error;
    }
  }

  // Call OpenAI with enhanced features
  async callOpenAI(
    prompt: string, 
    config: AIConfig = {}, 
    context?: ChatContext,
    options: AICallOptions = {}
  ) {
    try {
      const messages = this.buildMessages(prompt, context);
      
      const completion = await openai.chat.completions.create({
        model: config.model || 'gpt-4-turbo',
        messages,
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens ?? 1000,
        top_p: config.topP ?? 0.9,
        frequency_penalty: config.frequencyPenalty ?? 0.5,
        presence_penalty: config.presencePenalty ?? 0.5,
        stream: options.streamResponse || false,
      });

      if (options.streamResponse) {
        // Handle streaming response
        return this.processStreamResponse(completion);
      }

      return {
        response: completion.choices[0].message?.content || '',
        model: completion.model,
        usage: completion.usage,
        finish_reason: completion.choices[0].finish_reason,
      };
    } catch (error) {
      console.error('OpenAI error:', error);
      throw error;
    }
  }

  // Enhanced AI Chat with context awareness
  async aiChat(
    message: string,
    context: ChatContext = {},
    options: AICallOptions = {}
  ): Promise<any> {
    try {
      // Build full context with course/lesson information
      let fullPrompt = this.buildPrompt(message, context);

      // Use knowledge base if configured
      if (context.courseId) {
        const knowledgeContext = await this.queryKnowledgeBase({
          query: message,
          courseId: context.courseId,
          lessonId: context.lessonId,
          topK: 5,
        });
        
        if (knowledgeContext && knowledgeContext.length > 0) {
          const knowledgeText = knowledgeContext.map((chunk: any) => chunk.text).join('\n');
          fullPrompt = `Контекст из базы знаний:\n${knowledgeText}\n\nВопрос пользователя: ${message}`;
        }
      }

      // Use local model if configured, otherwise cloud model
      let response;
      let modelUsed = '';
      
      if (options.useLocalModel || process.env.USE_LOCAL_LLAMA === 'true') {
        try {
          const llamaResponse = await this.callLlamaLocal(fullPrompt, {
            model: process.env.LOCAL_MODEL || 'llama3',
            temperature: context.difficulty === 'beginner' ? 0.8 : 0.6,
            maxTokens: 1000,
          }, context);
          
          response = llamaResponse.response;
          modelUsed = llamaResponse.model || 'llama3';
        } catch (localError) {
          console.warn('Local model failed, falling back to cloud model:', localError);
          if (options.fallbackToCloud !== false) {
            const openaiResponse = await this.callOpenAI(fullPrompt, {
              model: context.difficulty === 'beginner' ? 'gpt-4' : 'gpt-4-turbo',
              temperature: context.difficulty === 'beginner' ? 0.8 : 0.6,
              maxTokens: 1000,
            }, context);
            response = openaiResponse.response;
            modelUsed = openaiResponse.model;
          } else {
            throw localError;
          }
        }
      } else {
        const openaiResponse = await this.callOpenAI(fullPrompt, {
          model: context.difficulty === 'beginner' ? 'gpt-4' : 'gpt-4-turbo',
          temperature: context.difficulty === 'beginner' ? 0.8 : 0.6,
          maxTokens: 1000,
        }, context);
        response = openaiResponse.response;
        modelUsed = openaiResponse.model;
      }

      // Store interaction in database for learning
      await this.storeInteraction({
        userId: context.userId,
        courseId: context.courseId,
        lessonId: context.lessonId,
        assignmentId: context.assignmentId,
        input: message,
        output: response,
        modelUsed,
        timestamp: new Date(),
      });

      return {
        response,
        modelUsed,
        context,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error('AI Chat error:', error);
      return {
        response: this.getFallbackResponse(message, context),
        modelUsed: 'fallback',
        context,
        timestamp: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // AI Hint generation with adaptive difficulty
  async generateHint(
    assignmentId: string,
    context: ChatContext,
    options: { difficulty?: 'easy' | 'medium' | 'hard' } = {}
  ) {
    try {
      const difficulty = options.difficulty || 'medium';
      const learningStyle = context.learningStyle || 'visual';

      let prompt = `Generate a helpful ${difficulty} hint for this assignment (ID: ${assignmentId}). ` +
                   `Consider the student's learning style: ${learningStyle}. ` +
                   `The hint should guide the student without giving away the answer. ` +
                   `Format: Clear, concise, and encouraging. ` +
                   `If the student has previously struggled with similar concepts, provide extra guidance.`;

      return await this.aiChat(prompt, {
        ...context,
        assignmentId,
      });
    } catch (error) {
      console.error('Hint generation error:', error);
      return {
        response: 'Try reviewing the previous lesson materials. Break the problem into smaller parts and tackle each one separately.',
        modelUsed: 'fallback',
        context,
        timestamp: new Date(),
      };
    }
  }

  // AI Practice problem generation
  async generatePracticeProblem(
    topic: string,
    context: ChatContext,
    options: { difficulty?: 'easy' | 'medium' | 'hard'; includeSolution?: boolean } = {}
  ) {
    try {
      const difficulty = options.difficulty || 'medium';
      const includeSolution = options.includeSolution ?? true;

      let prompt = `Generate a ${difficulty} practice problem about "${topic}" for a student learning platform. ` +
                   `Adapt to the student's learning style: ${context.learningStyle || 'general'}. ` +
                   `If their difficulty level is ${context.difficulty || 'unknown'}, adjust accordingly. ` +
                   `Include: 1. Problem statement 2. Expected solution approach 3. Hints if needed. ` +
                   `Format as JSON with keys: problem, solution, hints, expectedTime (in minutes), type (multiple-choice, code, essay, etc.).`;

      const response = await this.aiChat(prompt, context);
      
      try {
        // Try to parse as JSON
        return JSON.parse(response.response);
      } catch {
        // If can't parse, return structured object
        return {
          problem: response.response,
          solution: includeSolution ? 'Solution will be provided after attempt' : '',
          hints: [],
          expectedTime: 15,
          type: 'open-ended',
        };
      }
    } catch (error) {
      console.error('Practice problem generation error:', error);
      return {
        problem: 'Error generating practice problem. Please try again.',
        solution: '',
        hints: [],
        expectedTime: 0,
        type: 'text',
      };
    }
  }

  // Advanced conversation with memory and context persistence
  async continueConversation(
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    context: ChatContext,
    options: AICallOptions = {}
  ) {
    try {
      // Retrieve conversation history from database
      const history = await this.getConversationHistory(context.userId, context.courseId);
      
      // Combine history with new messages
      const fullMessages = [...history, ...messages];
      
      // Summarize if conversation is too long
      if (fullMessages.length > 20) {
        const summary = await this.summarizeConversation(fullMessages);
        const recentMessages = fullMessages.slice(-5); // Keep last 5 messages
        fullMessages = [{ role: 'system', content: `Previous conversation summary: ${summary}` }, ...recentMessages];
      }

      // Build the final prompt
      let prompt = 'Conversation history:\n';
      fullMessages.forEach((msg, i) => {
        prompt += `${msg.role.toUpperCase()}: ${msg.content}\n`;
      });
      prompt += '\nAssistant (continue the conversation):';

      return await this.aiChat(prompt, context, options);
    } catch (error) {
      console.error('Conversation continuation error:', error);
      throw error;
    }
  }

  // Knowledge base queries using vector search
  async queryKnowledgeBase(query: KnowledgeBaseQuery) {
    try {
      if (!pineconeClient || !process.env.PINECONE_INDEX) {
        console.warn('Pinecone not configured, returning empty results');
        return [];
      }

      const index = pineconeClient.index(process.env.PINECONE_INDEX);
      
      // Generate embeddings for the query
      const embeddingResponse = await openai.embeddings.create({
        model: 'text-embedding-ada-002',
        input: query.query,
      });
      
      const queryVector = embeddingResponse.data[0].embedding;
      
      // Query the knowledge base
      const queryResult = await index.query({
        vector: queryVector,
        topK: query.topK || 5,
        includeMetadata: true,
        filter: query.courseId ? { courseId: query.courseId } : undefined,
      });

      return queryResult.matches.map((match: any) => ({
        text: match.metadata.text,
        courseId: match.metadata.courseId,
        lessonId: match.metadata.lessonId,
        score: match.score,
      }));
    } catch (error) {
      console.error('Knowledge base query error:', error);
      return [];
    }
  }

  // Generate personalized learning path
  async generateLearningPath(userId: string, courseId: string, currentLevel: string) {
    try {
      const prompt = `Generate a personalized learning path for user ${userId} in course ${courseId}. ` +
                   `Current level: ${currentLevel}. ` +
                   `Consider: 1. Previous performance 2. Learning style 3. Time constraints 4. Goals. ` +
                   `Return as JSON with: modules, lessons, estimated time, prerequisites, difficulty progression.`;

      return await this.aiChat(prompt, { userId, courseId });
    } catch (error) {
      console.error('Learning path generation error:', error);
      return {
        response: 'Default learning path generated',
        modelUsed: 'fallback',
        context: { userId, courseId },
      };
    }
  }

  // Private helper methods
  private buildContext(context?: ChatContext): any {
    if (!context) return {};
    
    const builtContext: any = {};
    
    if (context.courseId) builtContext.courseId = context.courseId;
    if (context.lessonId) builtContext.lessonId = context.lessonId;
    if (context.assignmentId) builtContext.assignmentId = context.assignmentId;
    if (context.userProgress) builtContext.userProgress = context.userProgress;
    if (context.learningStyle) builtContext.learningStyle = context.learningStyle;
    if (context.difficulty) builtContext.difficulty = context.difficulty;
    
    return builtContext;
  }

  private buildMessages(prompt: string, context?: ChatContext): Array<{ role: string; content: string }> {
    const messages = [
      {
        role: 'system',
        content: `You are an educational AI tutor for an online learning platform. 
        Help students understand concepts step-by-step. Provide hints, ask guiding questions, 
        and clarify confusions. Adapt your responses to the student's learning style: ${context?.learningStyle || 'general'} 
        and difficulty level: ${context?.difficulty || 'general'}. Be encouraging and patient.`
      }
    ];

    if (context?.courseId) {
      messages.push({
        role: 'system',
        content: `Current course: ${context.courseId}. Provide relevant responses based on this course content.`
      });
    }

    messages.push({ role: 'user', content: prompt });
    return messages;
  }

  private buildPrompt(message: string, context?: ChatContext): string {
    let prompt = `You are an educational AI tutor for an online learning platform.\n\n`;
    
    if (context?.courseId) prompt += `Course: ${context.courseId}\n`;
    if (context?.lessonId) prompt += `Lesson: ${context.lessonId}\n`;
    if (context?.assignmentId) prompt += `Assignment: ${context.assignmentId}\n`;
    if (context?.learningStyle) prompt += `Learning Style: ${context.learningStyle}\n`;
    if (context?.difficulty) prompt += `Student Level: ${context.difficulty}\n`;
    if (context?.userProgress) prompt += `Progress: ${JSON.stringify(context.userProgress)}\n`;
    
    prompt += `\nStudent question: ${message}\n\n`;
    prompt += `Respond helpfully and educationally, providing step-by-step explanations. `;
    prompt += `Adapt your response to the student's learning style and difficulty level. `;
    prompt += `Be encouraging and provide hints rather than direct answers when appropriate.`;

    return prompt;
  }

  private getFallbackResponse(message: string, context: ChatContext): string {
    const fallbackResponses = [
      `I understand you're asking about: "${message}". I'm currently processing your request. Could you provide more details about ${context.courseId ? 'the course' : 'what you need help with'}?`,
      `Thanks for your question: "${message}". Let me think about this... Can you tell me more about what specifically you're struggling with?`,
      `I'm here to help you with: "${message}". To provide the best assistance, could you let me know your current understanding of this topic?`,
      `I've received your question about "${message}". For better help, please share any specific parts that are confusing you.`
    ];
    
    return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
  }

  private async storeInteraction(interaction: any) {
    if (!supabase) {
      console.warn('Supabase not configured, skipping interaction storage');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('ai_interactions')
        .insert([interaction]);

      if (error) {
        console.error('Error storing interaction:', error);
      }
    } catch (err) {
      console.error('Unexpected error storing interaction:', err);
    }
  }

  private async getConversationHistory(userId?: string, courseId?: string) {
    if (!supabase || !userId) {
      return [];
    }

    try {
      let query = supabase
        .from('ai_interactions')
        .select('input, output, timestamp')
        .eq('userId', userId)
        .order('timestamp', { ascending: false })
        .limit(10); // Get last 10 interactions

      if (courseId) {
        query = query.eq('courseId', courseId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching conversation history:', error);
        return [];
      }

      return data.map((interaction: any) => [
        { role: 'user', content: interaction.input },
        { role: 'assistant', content: interaction.output }
      ]).flat().slice(-10); // Return last 10 messages
    } catch (err) {
      console.error('Unexpected error fetching conversation history:', err);
      return [];
    }
  }

  private async summarizeConversation(messages: Array<{ role: string; content: string }>) {
    try {
      const summaryPrompt = `Summarize this conversation in 2-3 sentences, focusing on the main topics discussed: ${JSON.stringify(messages)}`;
      
      const response = await this.callOpenAI(summaryPrompt, {
        maxTokens: 200,
        temperature: 0.3,
      });
      
      return response.response;
    } catch (error) {
      console.error('Conversation summarization error:', error);
      return 'Conversation summary not available';
    }
  }

  private async processStreamResponse(response: any) {
    // Process streaming response if needed
    // This is a placeholder - implementation depends on specific streaming format
    return response;
  }
}

// Initialize the service
const aiService = new AIService();

// Export individual functions for backwards compatibility
export const callLlamaLocal = aiService.callLlamaLocal.bind(aiService);
export const callOpenAI = aiService.callOpenAI.bind(aiService);
export const aiChat = aiService.aiChat.bind(aiService);
export const generateHint = aiService.generateHint.bind(aiService);
export const generatePracticeProblem = aiService.generatePracticeProblem.bind(aiService);
export const continueConversation = aiService.continueConversation.bind(aiService);
export const queryKnowledgeBase = aiService.queryKnowledgeBase.bind(aiService);
export const generateLearningPath = aiService.generateLearningPath.bind(aiService);

// Export the class instance
export default aiService;