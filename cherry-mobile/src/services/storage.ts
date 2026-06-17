import AsyncStorage from '@react-native-async-storage/async-storage'

const KEYS = {
  SETTINGS: 'cherry_settings',
  CONVERSATIONS: 'cherry_conversations'
}

export async function saveSettings(data: any): Promise<void> {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(data))
}

export async function loadSettings(): Promise<any | null> {
  const raw = await AsyncStorage.getItem(KEYS.SETTINGS)
  return raw ? JSON.parse(raw) : null
}

export default { saveSettings, loadSettings }
