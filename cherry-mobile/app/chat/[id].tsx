import { useSQLiteContext } from 'expo-sqlite'
import { useLocalSearchParams, router } from 'expo-router'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  View, FlatList, StyleSheet, KeyboardAvoidingView, Platform, Alert,
  Text, TouchableOpacity,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSettings } from '../../src/store/settings'
import { streamChat } from '../../src/services/ai'
import type { Message } from '../../src/types'
import ChatBubble from '../../src/components/ChatBubble'
import MessageInput from '../../src/components/MessageInput'

export default function ChatPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const db = useSQLiteContext()
  const insets = useSafeAreaInsets()
  const { settings, getProvider } = useSettings()
  const [messages, setMessages] = useState<Message[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [conversationTitle, setConversationTitle] = useState('对话')
  const flatListRef = useRef<FlatList>(null)

  // Load conversation
  useEffect(() => {
    loadConversation()
  }, [id])

  const loadConversation = useCallback(async () => {
    const conv = await db.getFirstAsync<any>('SELECT * FROM conversations WHERE id = ?', id)
    if (!conv) {
      Alert.alert('对话不存在', '', [{ text: '返回', onPress: () => router.back() }])
      return
    }

    if (conv.title) setConversationTitle(conv.title)

    const msgRows = await db.getAllAsync<any>(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp ASC', id
    )
    setMessages(msgRows.map(m => ({
      id: m.id,
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
      model: m.model,
      providerId: m.provider_id,
    })))
  }, [db, id])

  const saveMessage = useCallback(async (message: Message) => {
    await db.runAsync(
      'INSERT INTO messages (id, conversation_id, role, content, timestamp, model, provider_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      message.id, id, message.role, message.content, message.timestamp, message.model ?? null, message.providerId ?? null
    )
    await db.runAsync('UPDATE conversations SET updated_at = ? WHERE id = ?', Date.now(), id)
  }, [db, id])

  const updateConversationTitle = useCallback(async (title: string) => {
    setConversationTitle(title)
    await db.runAsync('UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?', title, Date.now(), id)
  }, [db, id])

  const handleSend = useCallback(async (text: string) => {
    const conv = await db.getFirstAsync<any>('SELECT * FROM conversations WHERE id = ?', id)
    if (!conv) return

    const provider = getProvider(conv.provider_id)
    if (!provider || !provider.apiKey) {
      Alert.alert('请先配置 API Key', '该服务商的 API Key 未设置，请前往设置页面配置')
      return
    }

    const userMsg: Message = {
      id: 'msg-' + Date.now() + '-user',
      role: 'user',
      content: text,
      timestamp: Date.now(),
    }

    const assistantId = 'msg-' + Date.now() + '-assistant'
    const assistantMsg: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      model: conv.model,
      providerId: conv.provider_id,
    }

    // Auto-title from first message
    const isFirstMessage = messages.length === 0
    if (isFirstMessage) {
      const title = text.length > 30 ? text.slice(0, 30) + '...' : text
      await updateConversationTitle(title)
    }

    setMessages(prev => [...prev, userMsg, assistantMsg])
    setIsStreaming(true)

    await saveMessage(userMsg)

    // Assemble full context for API
    const fullMessages = [...messages, userMsg]

    await streamChat(
      conv.model,
      provider,
      fullMessages,
      {
        onToken: (token) => {
          setMessages(prev => prev.map(m =>
            m.id === assistantId ? { ...m, content: m.content + token } : m
          ))
        },
        onComplete: async (fullText) => {
          assistantMsg.content = fullText
          await saveMessage(assistantMsg)
          setIsStreaming(false)
        },
        onError: (error) => {
          setIsStreaming(false)
          setMessages(prev => prev.map(m =>
            m.id === assistantId ? { ...m, content: '错误: ' + error.message } : m
          ))
        }
      }
    )
  }, [db, id, messages, getProvider, saveMessage, updateConversationTitle])

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>{'? 返回'}</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{conversationTitle}</Text>
        <View style={styles.headerRight} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={m => m.id}
        renderItem={({ item, index }) => (
          <ChatBubble
            message={item}
            isStreaming={isStreaming && index === messages.length - 1 && item.role === 'assistant'}
          />
        )}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        showsVerticalScrollIndicator={false}
      />

      <MessageInput onSend={handleSend} disabled={isStreaming} />
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#C6C6C8',
  },
  backButton: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  backText: {
    fontSize: 17,
    color: '#007AFF',
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerRight: {
    width: 60,
  },
  messageList: {
    paddingVertical: 8,
    paddingBottom: 16,
  },
})
