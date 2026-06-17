import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import type { Provider } from '../types'

interface Props {
  provider: Provider
  isSelected: boolean
  onSelect: () => void
  onEdit: () => void
}

export default function ProviderCard({ provider, isSelected, onSelect, onEdit }: Props) {
  return (
    <TouchableOpacity
      style={[styles.card, isSelected && styles.selected]}
      onPress={onSelect}
    >
      <View style={styles.info}>
        <Text style={styles.name}>{provider.name}</Text>
        <Text style={styles.detail}>
          {provider.models.length} 个模型
          {provider.baseUrl ? ` · ${provider.baseUrl}` : ''}
        </Text>
        <Text style={styles.keyStatus}>
          API Key: {provider.apiKey ? '? 已设置' : '○ 未设置'}
        </Text>
      </View>
      <TouchableOpacity style={styles.editButton} onPress={onEdit}>
        <Text style={styles.editText}>编辑</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  selected: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F7FF',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  detail: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },
  keyStatus: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  }
})
