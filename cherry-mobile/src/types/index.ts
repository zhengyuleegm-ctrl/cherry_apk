export interface Provider {
  id: string
  name: string
  apiKey: string
  baseUrl: string
  models: string[]
  enabled: boolean
}

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
  model?: string
  providerId?: string
}

export interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: Message[]
  providerId: string
  model: string
}

export interface AppSettings {
  providers: Provider[]
  theme: 'light' | 'dark' | 'system'
  defaultProviderId: string
  defaultModel: string
}
