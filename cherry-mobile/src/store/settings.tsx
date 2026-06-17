import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import AsyncStorage from '../services/storage'
import type { Provider, AppSettings } from '../types'
import { DEFAULT_PROVIDERS } from '../services/ai'

const DEFAULT_SETTINGS: AppSettings = {
  providers: DEFAULT_PROVIDERS,
  theme: 'system',
  defaultProviderId: 'openai',
  defaultModel: 'gpt-4o'
}

interface SettingsContextType {
  settings: AppSettings
  getProvider: (id: string) => Provider | undefined
  updateProvider: (id: string, updates: Partial<Provider>) => Promise<void>
  addProvider: (provider: Provider) => Promise<void>
  removeProvider: (id: string) => Promise<void>
  setDefaultProvider: (id: string) => Promise<void>
  setDefaultModel: (model: string) => Promise<void>
  resetSettings: () => Promise<void>
}

const SettingsContext = createContext<SettingsContextType | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    AsyncStorage.loadSettings().then(s => {
      if (s) setSettings(s)
      setLoaded(true)
    })
  }, [])

  const save = async (newSettings: AppSettings) => {
    setSettings(newSettings)
    await AsyncStorage.saveSettings(newSettings)
  }

  const getProvider = (id: string) => settings.providers.find(p => p.id === id)

  const updateProvider = async (id: string, updates: Partial<Provider>) => {
    const newSettings = {
      ...settings,
      providers: settings.providers.map(p => p.id === id ? { ...p, ...updates } : p)
    }
    await save(newSettings)
  }

  const addProvider = async (provider: Provider) => {
    const newSettings = {
      ...settings,
      providers: [...settings.providers, provider]
    }
    await save(newSettings)
  }

  const removeProvider = async (id: string) => {
    const newSettings = {
      ...settings,
      providers: settings.providers.filter(p => p.id !== id)
    }
    await save(newSettings)
  }

  const setDefaultProvider = async (id: string) => {
    await save({ ...settings, defaultProviderId: id })
  }

  const setDefaultModel = async (model: string) => {
    await save({ ...settings, defaultModel: model })
  }

  const resetSettings = async () => {
    await save(DEFAULT_SETTINGS)
  }

  if (!loaded) return null

  return (
    <SettingsContext.Provider value={{
      settings, getProvider, updateProvider,
      addProvider, removeProvider, setDefaultProvider,
      setDefaultModel, resetSettings
    }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider')
  return ctx
}
