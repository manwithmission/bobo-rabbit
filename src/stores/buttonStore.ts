import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useButtonStore = defineStore('button', () => {
  const isVisible = ref(true)
  const position = ref('bottom-right')
  const clickCount = ref(0)

  const loadSettings = async () => {
    return new Promise<void>((resolve) => {
      chrome.storage.sync.get(
        ['isVisible', 'position', 'clickCount'],
        (result: { [key: string]: unknown }) => {
          if (result.isVisible !== undefined) isVisible.value = result.isVisible as boolean
          if (result.position !== undefined) position.value = result.position as string
          if (result.clickCount !== undefined) clickCount.value = result.clickCount as number
          resolve()
        }
      )
    })
  }

  const saveSettings = async () => {
    return new Promise<void>((resolve) => {
      chrome.storage.sync.set(
        {
          isVisible: isVisible.value,
          position: position.value,
          clickCount: clickCount.value,
        },
        () => resolve()
      )
    })
  }

  const incrementClickCount = async () => {
    clickCount.value++
    await saveSettings()
  }

  return {
    isVisible,
    position,
    clickCount,
    loadSettings,
    saveSettings,
    incrementClickCount,
  }
})
