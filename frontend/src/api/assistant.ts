import { api } from './client'

export type AssistantRole = 'user' | 'assistant'

export interface AssistantMessage {
  role: AssistantRole
  content: string
}

export interface AssistantReply {
  reply: string
}

/** Sends the recent conversation to the backend assistant and returns its answer. */
export function chat(messages: AssistantMessage[]): Promise<AssistantReply> {
  return api.post<AssistantReply>('/api/assistant/chat', { messages })
}
