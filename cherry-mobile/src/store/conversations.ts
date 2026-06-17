import { useSQLiteContext } from 'expo-sqlite'
import { useCallback, useEffect, useState } from 'react'
import type { Conversation, Message } from '../types'

export function useConversations() {
  const db = useSQLiteContext()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const rows = await db.getAllAsync<any>(
      'SELECT c.*, (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) as msg_count FROM conversations c ORDER BY c.updated_at DESC'
    )
    setConversations(rows.map(r => ({
      id: r.id,
      title: r.title || 'ÐÂ¶Ô»°',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      providerId: r.provider_id,
      model: r.model,
      messages: []
    })))
    setLoading(false)
  }, [db])

  useEffect(() => { load() }, [load])

  const create = useCallback(async (id: string, title: string, providerId: string, model: string): Promise<string> => {
    const now = Date.now()
    await db.runAsync(
      'INSERT INTO conversations (id, title, created_at, updated_at, provider_id, model) VALUES (?, ?, ?, ?, ?, ?)',
      id, title, now, now, providerId, model
    )
    await load()
    return id
  }, [db, load])

  const remove = useCallback(async (id: string) => {
    await db.runAsync('DELETE FROM messages WHERE conversation_id = ?', id)
    await db.runAsync('DELETE FROM conversations WHERE id = ?', id)
    await load()
  }, [db, load])

  const updateTitle = useCallback(async (id: string, title: string) => {
    await db.runAsync('UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?', title, Date.now(), id)
    await load()
  }, [db, load])

  return { conversations, loading, create, remove, updateTitle, reload: load }
}
