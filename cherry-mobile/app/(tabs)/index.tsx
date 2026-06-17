import { useSQLiteContext } from 'expo-sqlite'
import { router } from 'expo-router'
import React, { useCallback, useEffect, useState } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Alert, TextInput, Modal, Platform
} from 'react-native'
import { useSettings } from '../../src/store/settings'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

interface ChatItem {
  id: string
  title: string
  updatedAt: number
  messageCount: number
}

export default function ChatListPage() {
  const db = useSQLiteContext()
  const insets = useSafeAreaInsets()
  const { settings } = useSettings()
  const [chats, setChats] = useState<ChatItem[]>([])
  const [showNewChat, setShowNewChat] = useState(false)

  const loadChats = useCallback(async () => {
    const rows = await db.getAllAsync<any>(
      `SELECT c.*, (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) as msg_count
       FROM conversations c ORDER BY c.updated_at DESC`
    )
    setChats(rows.map(r => ({
      id: r.id,
      title: r.title || '新对话',
      updatedAt: r.updated_at,
      messageCount: r.msg_count,
    })))
  }, [db])

  useEffect(() => { loadChats() }, [loadChats])

  const createNewChat = useCallback(async () => {
    const provider = settings.providers.find(p => p.id === settings.defaultProviderId)
    if (!provider || !provider.apiKey) {
      Alert.alert('请先配置 API Key', '前往设置页面添加 API Key', [
        { text: '取消' },
        { text: '去设置', onPress: () => router.push('/settings') }
      ])
      return
    }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const now = Date.now()
    await db.runAsync(
      'INSERT INTO conversations (id, title, created_at, updated_at, provider_id, model) VALUES (?, ?, ?, ?, ?, ?)',
      id, '新对话', now, now, settings.defaultProviderId, settings.defaultModel
    )
    router.push(`/chat/${id}`)
  }, [db, settings])

  const deleteChat = useCallback((id: string, title: string) => {
    Alert.alert('删除对话', `确定删除"${title}"？`, [
      { text: '取消' },
      { text: '删除', style: 'destructive', onPress: async () => {
        await db.runAsync('DELETE FROM messages WHERE conversation_id = ?', id)
        await db.runAsync('DELETE FROM conversations WHERE id = ?', id)
        await loadChats()
      }}
    ])
  }, [db, loadChats])

  const formatDate = (ts: number) => {
    const d = new Date(ts)
    const now = new Date()
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)

    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    }
    if (d.toDateString() === yesterday.toDateString()) {
      return '昨天'
    }
    return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }

  const renderItem = ({ item }: { item: ChatItem }) => (
    <TouchableOpacity
      style={styles.chatItem}
      onPress={() => router.push(`/chat/${item.id}`)}
      onLongPress={() => deleteChat(item.id, item.title)}
    >
      <View style={styles.chatInfo}>
        <Text style={styles.chatTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.chatMeta}>
          {item.messageCount} 条消息 · {formatDate(item.updatedAt)}
        </Text>
      </View>
      <Text style={styles.chevron}>?</Text>
    </TouchableOpacity>
  )

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cherry Mobile</Text>
        <TouchableOpacity style={styles.newButton} onPress={createNewChat}>
          <Text style={styles.newButtonText}>新建</Text>
        </TouchableOpacity>
      </View>

      {chats.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>??</Text>
          <Text style={styles.emptyTitle}>暂无对话</Text>
          <Text style={styles.emptyText}>点击"新建"开始聊天</Text>
          <TouchableOpacity style={styles.startButton} onPress={createNewChat}>
            <Text style={styles.startButtonText}>开始第一个对话</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={chats}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000000',
  },
  newButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  newButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 4,
  },
  chatInfo: {
    flex: 1,
  },
  chatTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
  },
  chatMeta: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },
  chevron: {
    fontSize: 20,
    color: '#C7C7CC',
    marginLeft: 8,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#3C3C43',
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 4,
    marginBottom: 20,
  },
  startButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
})
