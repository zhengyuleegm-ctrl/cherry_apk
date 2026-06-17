import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Modal, Alert, Switch,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSettings } from '../../src/store/settings'
import ProviderCard from '../../src/components/ProviderCard'
import type { Provider } from '../../src/types'

export default function SettingsPage() {
  const insets = useSafeAreaInsets()
  const { settings, updateProvider, setDefaultProvider, setDefaultModel } = useSettings()

  const [editingProvider, setEditingProvider] = useState<Provider | null>(null)
  const [editApiKey, setEditApiKey] = useState('')
  const [editBaseUrl, setEditBaseUrl] = useState('')
  const [editModels, setEditModels] = useState('')

  const openEditor = (p: Provider) => {
    setEditingProvider(p)
    setEditApiKey(p.apiKey)
    setEditBaseUrl(p.baseUrl)
    setEditModels(p.models.join(', '))
  }

  const saveEditor = async () => {
    if (!editingProvider) return
    const models = editModels.split(',').map(m => m.trim()).filter(Boolean)
    await updateProvider(editingProvider.id, {
      apiKey: editApiKey,
      baseUrl: editBaseUrl,
      models,
    })
    setEditingProvider(null)
    Alert.alert('已保存', editingProvider.name + ' 配置已更新')
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>设置</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>AI 服务商</Text>
        <Text style={styles.sectionDesc}>选择默认服务商并配置 API Key</Text>

        {settings.providers.map(provider => (
          <ProviderCard
            key={provider.id}
            provider={provider}
            isSelected={settings.defaultProviderId === provider.id}
            onSelect={() => setDefaultProvider(provider.id)}
            onEdit={() => openEditor(provider)}
          />
        ))}

        <View style={styles.defaultSection}>
          <Text style={styles.sectionTitle}>默认模型</Text>
          <Text style={styles.sectionDesc}>当前默认模型: {settings.defaultModel}</Text>
          <TextInput
            style={styles.modelInput}
            value={settings.defaultModel}
            onChangeText={setDefaultModel}
            placeholder="输入模型名称 (如 gpt-4o)"
            placeholderTextColor="#8E8E93"
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Edit Provider Modal */}
      <Modal visible={!!editingProvider} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>
              配置 {editingProvider?.name}
            </Text>

            <Text style={styles.label}>API Key</Text>
            <TextInput
              style={styles.input}
              value={editApiKey}
              onChangeText={setEditApiKey}
              placeholder="sk-..."
              placeholderTextColor="#8E8E93"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />

            <Text style={styles.label}>Base URL (可选)</Text>
            <TextInput
              style={styles.input}
              value={editBaseUrl}
              onChangeText={setEditBaseUrl}
              placeholder="https://api.openai.com/v1"
              placeholderTextColor="#8E8E93"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>模型列表 (逗号分隔)</Text>
            <TextInput
              style={[styles.input, styles.modelsInput]}
              value={editModels}
              onChangeText={setEditModels}
              placeholder="gpt-4o, gpt-4o-mini, ..."
              placeholderTextColor="#8E8E93"
              autoCapitalize="none"
              autoCorrect={false}
              multiline
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setEditingProvider(null)}
              >
                <Text style={styles.cancelButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={saveEditor}
              >
                <Text style={styles.saveButtonText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000000',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3C3C43',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 4,
  },
  sectionDesc: {
    fontSize: 13,
    color: '#8E8E93',
    marginHorizontal: 16,
    marginBottom: 8,
  },
  defaultSection: {
    marginTop: 8,
  },
  modelInput: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3C3C43',
    marginTop: 12,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
  },
  modelsInput: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F2F2F7',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
})
