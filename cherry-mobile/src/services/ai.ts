import { streamText as aiStreamText } from 'ai'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { createAnthropic } from '@ai-sdk/anthropic'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createOpenAI } from '@ai-sdk/openai'
import type { Provider, Message } from '../types'

export type ProviderType = 'openai' | 'openai-compatible' | 'anthropic' | 'google'

interface StreamCallbacks {
  onToken: (token: string) => void
  onComplete: (fullText: string) => void
  onError: (error: Error) => void
}

function createClient(provider: Provider) {
  const baseUrl = provider.baseUrl || undefined

  switch (provider.id) {
    case 'openai':
      return {
        client: createOpenAI({ apiKey: provider.apiKey, baseURL: baseUrl }),
        type: 'openai' as ProviderType
      }
    case 'anthropic':
      return {
        client: createAnthropic({ apiKey: provider.apiKey, baseURL: baseUrl }),
        type: 'anthropic' as ProviderType
      }
    case 'google':
      return {
        client: createGoogleGenerativeAI({ apiKey: provider.apiKey, baseURL: baseUrl }),
        type: 'google' as ProviderType
      }
    default:
      return {
        client: createOpenAICompatible({ apiKey: provider.apiKey, baseURL: baseUrl || 'https://api.openai.com/v1', name: provider.id }),
        type: 'openai-compatible' as ProviderType
      }
  }
}

export function getModelClient(modelId: string, provider: Provider) {
  const { client, type } = createClient(provider)
  
  switch (type) {
    case 'openai':
      return (client as ReturnType<typeof createOpenAI>).chat(modelId)
    case 'anthropic':
      return (client as ReturnType<typeof createAnthropic>).languageModel(modelId)
    case 'google':
      return (client as ReturnType<typeof createGoogleGenerativeAI>).generativeAI(modelId)
    case 'openai-compatible':
    default:
      return (client as ReturnType<typeof createOpenAICompatible>).chatModel(modelId)
  }
}

export async function streamChat(
  modelId: string,
  provider: Provider,
  messages: Message[],
  callbacks: StreamCallbacks
): Promise<void> {
  try {
    const model = getModelClient(modelId, provider)

    const systemMessage = messages.find(m => m.role === 'system')
    const chatMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      }))

    const result = aiStreamText({
      model,
      system: systemMessage?.content,
      messages: chatMessages
    })

    let fullText = ''
    for await (const chunk of result.textStream) {
      fullText += chunk
      callbacks.onToken(chunk)
    }

    callbacks.onComplete(fullText)
  } catch (error) {
    callbacks.onError(error instanceof Error ? error : new Error(String(error)))
  }
}

export const DEFAULT_PROVIDERS: Provider[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo', 'o1', 'o3-mini'],
    enabled: true
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    apiKey: '',
    baseUrl: 'https://api.anthropic.com',
    models: ['claude-sonnet-4-20250514', 'claude-haiku-3-5-sonnet-20241022', 'claude-3-5-haiku-latest', 'claude-3-opus-latest'],
    enabled: true
  },
  {
    id: 'google',
    name: 'Google Gemini',
    apiKey: '',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'],
    enabled: true
  },
  {
    id: 'custom',
    name: '×Ô¶¨Òå (OpenAI Compatible)',
    apiKey: '',
    baseUrl: '',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo'],
    enabled: true
  }
]
