import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import type { Message } from '../types'

interface Props {
  message: Message
  isStreaming?: boolean
}

export default function ChatBubble({ message, isStreaming }: Props) {
  const isUser = message.role === 'user'

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.botContainer]}>
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.botBubble]}>
        <Text style={[styles.text, isUser ? styles.userText : styles.botText]}>
          {message.content}
          {isStreaming && <Text style={styles.cursor}>¨…</Text>}
        </Text>
      </View>
      {message.model && !isUser && (
        <Text style={styles.modelLabel}>{message.model}</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    marginHorizontal: 12,
    flexDirection: 'row',
  },
  userContainer: {
    justifyContent: 'flex-end',
  },
  botContainer: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubble: {
    backgroundColor: '#007AFF',
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: '#E9E9EB',
    borderBottomLeftRadius: 4,
  },
  text: {
    fontSize: 16,
    lineHeight: 22,
  },
  userText: {
    color: '#FFFFFF',
  },
  botText: {
    color: '#000000',
  },
  cursor: {
    color: '#000000',
    opacity: 0.6,
  },
  modelLabel: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 4,
    marginLeft: 4,
    position: 'absolute',
    bottom: -16,
    left: 0,
  }
})
