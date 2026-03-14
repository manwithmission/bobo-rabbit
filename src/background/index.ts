// Background Service Worker
chrome.runtime.onInstalled.addListener(() => {
  // 初始化默认设置
  chrome.storage.sync.set({
    isVisible: true,
    position: 'bottom-right',
    clickCount: 0,
  })
  console.log('BoBo Rabbit Extension installed!')
})

// 监听来自content script的消息
chrome.runtime.onMessage.addListener(
  (
    message: { type: string },
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void
  ) => {
    if (message.type === 'OPEN_BAIDU') {
      chrome.tabs.create({ url: 'https://www.baidu.com' })
      // 更新点击计数
      chrome.storage.sync.get(['clickCount'], (result: { [key: string]: unknown }) => {
        const count = ((result.clickCount as number) || 0) + 1
        chrome.storage.sync.set({ clickCount: count })
      })
      sendResponse({ success: true })
    }
    return true
  }
)
