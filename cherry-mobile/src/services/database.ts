import * as SQLite from 'expo-sqlite'
import { type Conversation, type Message } from '../types'

let db: SQLite.SQLiteDatabase

export async function initDatabase(): Promise<void> {
  db = await SQLite.openDatabaseAsync('cherry-mobile.db')
  
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      provider_id TEXT NOT NULL DEFAULT '',
      model TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      model TEXT,
      provider_id TEXT,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id);
  `)
}

export async function getAllConversations(): Promise<Conversation[]> {
  const rows = await db.getAllAsync<any>('SELECT * FROM conversations ORDER BY updated_at DESC')
  const result: Conversation[] = []
  for (const row of rows) {
    const messages = await db.getAllAsync<any>(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp ASC',
      row.id
    )
    result.push({
      id: row.id,
      title: row.title,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      providerId: row.provider_id,
      model: row.model,
      messages: messages.map(m => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: m.timestamp,
        model: m.model,
        providerId: m.provider_id
      }))
    })
  }
  return result
}

export async function getConversation(id: string): Promise<Conversation | null> {
  const row = await db.getFirstAsync<any>('SELECT * FROM conversations WHERE id = ?', id)
  if (!row) return null
  const messages = await db.getAllAsync<any>(
    'SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp ASC',
    id
  )
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    providerId: row.provider_id,
    model: row.model,
    messages: messages.map(m => ({
      id: m.id,
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
      model: m.model,
      providerId: m.provider_id
    }))
  }
}

export async function createConversation(id: string, title: string, providerId: string, model: string): Promise<string> {
  const now = Date.now()
  await db.runAsync(
    'INSERT INTO conversations (id, title, created_at, updated_at, provider_id, model) VALUES (?, ?, ?, ?, ?, ?)',
    id, title, now, now, providerId, model
  )
  return id
}

export async function updateConversationTitle(id: string, title: string): Promise<void> {
  await db.runAsync('UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?', title, Date.now(), id)
}

export async function deleteConversation(id: string): Promise<void> {
  await db.runAsync('DELETE FROM messages WHERE conversation_id = ?', id)
  await db.runAsync('DELETE FROM conversations WHERE id = ?', id)
}

export async function addMessage(conversationId: string, message: Message): Promise<void> {
  await db.runAsync(
    'INSERT INTO messages (id, conversation_id, role, content, timestamp, model, provider_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
    message.id, conversationId, message.role, message.content, message.timestamp, message.model ?? null, message.providerId ?? null
  )
  await db.runAsync('UPDATE conversations SET updated_at = ? WHERE id = ?', Date.now(), conversationId)
}
