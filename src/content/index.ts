// Content Script - 注入悬浮按钮到网页
// 样式内联注入，绕过 @crxjs/vite-plugin 的 CSS 处理 bug

const BOBO_STYLES = `
#bobo-rabbit-btn-container {
  position: fixed;
  z-index: 2147483647;
  user-select: none;
  cursor: grab;
  transition: filter 0.3s ease;
}
#bobo-rabbit-btn-container:active { cursor: grabbing; }
.bobo-btn-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}
.bobo-main-btn {
  position: relative;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  background: linear-gradient(135deg, #1a1a3e 0%, #0d1b2a 100%);
  box-shadow: 0 4px 20px rgba(66,133,244,0.5), 0 0 0 2px rgba(66,133,244,0.3), inset 0 1px 0 rgba(255,255,255,0.1);
  transition: all 0.3s cubic-bezier(0.34,1.56,0.64,1);
  overflow: hidden;
  outline: none;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bobo-main-btn:hover {
  transform: scale(1.12);
  box-shadow: 0 6px 28px rgba(66,133,244,0.7), 0 0 0 3px rgba(66,133,244,0.5), inset 0 1px 0 rgba(255,255,255,0.15);
}
.bobo-main-btn.clicked { animation: boboClickPulse 0.6s ease; }
@keyframes boboClickPulse {
  0%   { transform: scale(1); }
  30%  { transform: scale(0.92); }
  60%  { transform: scale(1.15); }
  100% { transform: scale(1); }
}
.bobo-btn-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  position: relative;
  width: 100%;
  height: 100%;
}
.bobo-plugin-icon {
  width: 42px;
  height: 42px;
  object-fit: contain;
  border-radius: 50%;
  transition: transform 0.3s ease;
  filter: drop-shadow(0 2px 8px rgba(66,133,244,0.5));
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
}
.bobo-main-btn:hover .bobo-plugin-icon { transform: rotate(8deg) scale(1.15); }
.bobo-ripple {
  position: absolute; inset: 0; border-radius: 50%;
  background: radial-gradient(circle, rgba(66,133,244,0.3) 0%, transparent 70%);
  animation: boboRipple 2s infinite;
  pointer-events: none;
}
@keyframes boboRipple {
  0%   { transform: scale(1);   opacity: 0.8; }
  50%  { transform: scale(1.4); opacity: 0; }
  100% { transform: scale(1);   opacity: 0.8; }
}
#bobo-rabbit-btn-container::after {
  content: ''; position: absolute; inset: -8px; border-radius: 50%;
  background: transparent; border: 2px solid rgba(66,133,244,0.3);
  animation: boboGlow 2.5s ease-in-out infinite; pointer-events: none;
  width: calc(100% + 16px); height: calc(100% + 16px);
}
@keyframes boboGlow {
  0%, 100% { transform: scale(1);    opacity: 0.5; }
  50%       { transform: scale(1.15); opacity: 0; }
}
.bobo-tooltip {
  position: absolute; right: calc(100% + 12px); top: 50%;
  transform: translateY(-50%) translateX(8px);
  background: linear-gradient(135deg,#1a1a3e,#0d1b2a);
  color: #fff; font-size: 12px;
  font-family: 'PingFang SC','Microsoft YaHei',sans-serif;
  font-weight: 500; white-space: nowrap; padding: 6px 12px;
  border-radius: 20px; border: 1px solid rgba(66,133,244,0.4);
  box-shadow: 0 4px 16px rgba(0,0,0,0.4);
  opacity: 0; pointer-events: none;
  transition: all 0.25s cubic-bezier(0.34,1.56,0.64,1);
}
.bobo-tooltip::after {
  content: ''; position: absolute; right: -6px; top: 50%;
  transform: translateY(-50%); border: 6px solid transparent;
  border-left-color: rgba(66,133,244,0.4); border-right: none;
}
.bobo-btn-wrapper:hover .bobo-tooltip { opacity: 1; transform: translateY(-50%) translateX(0); }
#bobo-rabbit-btn-container { animation: boboEnter 0.6s cubic-bezier(0.34,1.56,0.64,1) forwards; }
@keyframes boboEnter {
  0%   { opacity: 0; transform: scale(0) rotate(-180deg); }
  100% { opacity: 1; transform: scale(1) rotate(0deg); }
}
`

function injectStyles() {
  const existing = document.getElementById('bobo-rabbit-styles')
  if (existing) return
  const style = document.createElement('style')
  style.id = 'bobo-rabbit-styles'
  style.textContent = BOBO_STYLES
  document.head.appendChild(style)
}

interface Settings {
  isVisible: boolean
  position: string
}

class FloatingButton {
  private container: HTMLDivElement | null = null
  private dragStartX = 0
  private dragStartY = 0
  private btnStartX = 0
  private btnStartY = 0
  private hasDragged = false
  private settings: Settings = {
    isVisible: true,
    position: 'bottom-right',
  }

  constructor() {
    this.init()
  }

  private async init() {
    injectStyles()
    await this.loadSettings()
    this.createButton()
    this.listenMessages()
    this.watchStorageChanges()
  }

  private async loadSettings(): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['isVisible', 'position'], (result: { [key: string]: unknown }) => {
        if (result.isVisible !== undefined) this.settings.isVisible = result.isVisible as boolean
        if (result.position !== undefined) this.settings.position = result.position as string
        resolve()
      })
    })
  }

  private createButton() {
    // 防止重复创建
    const existing = document.getElementById('bobo-rabbit-btn-container')
    if (existing) existing.remove()

    this.container = document.createElement('div')
    this.container.id = 'bobo-rabbit-btn-container'
    this.container.setAttribute('data-extension', 'bobo-rabbit')

    this.setPosition(this.settings.position)

    if (!this.settings.isVisible) {
      this.container.style.display = 'none'
    }

    // 内部HTML结构
    const iconUrl = chrome.runtime.getURL('icons/rabbit_icon48.png')
    this.container.innerHTML = `
      <div class="bobo-btn-wrapper">
        <button class="bobo-main-btn" id="bobo-main-btn" title="跳转百度">
          <div class="bobo-btn-inner">
            <img class="bobo-plugin-icon" src="${iconUrl}" alt="BoBo Rabbit" draggable="false" />
          </div>
          <div class="bobo-ripple"></div>
        </button>
        <div class="bobo-tooltip">
          <span>🐰 点击跳转百度</span>
        </div>
      </div>
    `

    document.body.appendChild(this.container)

    this.bindEvents()
  }

  private setPosition(position: string) {
    if (!this.container) return
    // 重置所有定位
    this.container.style.top = ''
    this.container.style.bottom = ''
    this.container.style.left = ''
    this.container.style.right = ''

    switch (position) {
      case 'top-left':
        this.container.style.top = '80px'
        this.container.style.left = '20px'
        break
      case 'top-right':
        this.container.style.top = '80px'
        this.container.style.right = '20px'
        break
      case 'bottom-left':
        this.container.style.bottom = '80px'
        this.container.style.left = '20px'
        break
      case 'bottom-right':
      default:
        this.container.style.bottom = '80px'
        this.container.style.right = '20px'
        break
    }
  }

  private bindEvents() {
    const btn = this.container?.querySelector('#bobo-main-btn') as HTMLButtonElement
    if (!btn) return

    // 点击事件（跳转百度）
    btn.addEventListener('click', (e) => {
      if (this.hasDragged) {
        e.preventDefault()
        return
      }
      this.triggerClickEffect(btn)
      chrome.runtime.sendMessage({ type: 'OPEN_BAIDU' })
    })

    // 拖拽功能
    this.container!.addEventListener('mousedown', (e) => {
      this.hasDragged = false
      const rect = this.container!.getBoundingClientRect()
      this.dragStartX = e.clientX
      this.dragStartY = e.clientY
      this.btnStartX = rect.left
      this.btnStartY = rect.top

      const onMouseMove = (e: MouseEvent) => {
        const dx = e.clientX - this.dragStartX
        const dy = e.clientY - this.dragStartY
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
          this.hasDragged = true
          if (this.container) {
            this.container.style.right = ''
            this.container.style.bottom = ''
            this.container.style.left = `${this.btnStartX + dx}px`
            this.container.style.top = `${this.btnStartY + dy}px`
          }
        }
      }

      const onMouseUp = () => {
        document.removeEventListener('mousemove', onMouseMove)
        document.removeEventListener('mouseup', onMouseUp)
        // 短暂延迟后重置拖拽标记，防止click触发
        setTimeout(() => { this.hasDragged = false }, 100)
      }

      document.addEventListener('mousemove', onMouseMove)
      document.addEventListener('mouseup', onMouseUp)
    })

    // 触摸支持
    this.container!.addEventListener('touchstart', (e) => {
      const touch = e.touches[0]
      const rect = this.container!.getBoundingClientRect()
      this.hasDragged = false
      this.dragStartX = touch.clientX
      this.dragStartY = touch.clientY
      this.btnStartX = rect.left
      this.btnStartY = rect.top
    }, { passive: true })

    this.container!.addEventListener('touchmove', (e) => {
      const touch = e.touches[0]
      const dx = touch.clientX - this.dragStartX
      const dy = touch.clientY - this.dragStartY
      this.hasDragged = true
      if (this.container) {
        this.container.style.right = ''
        this.container.style.bottom = ''
        this.container.style.left = `${this.btnStartX + dx}px`
        this.container.style.top = `${this.btnStartY + dy}px`
      }
    }, { passive: true })
  }

  private triggerClickEffect(btn: HTMLButtonElement) {
    btn.classList.add('clicked')
    setTimeout(() => btn.classList.remove('clicked'), 600)
  }

  private listenMessages() {
    chrome.runtime.onMessage.addListener((message: Record<string, unknown>) => {
      if (message.type === 'TOGGLE_VISIBILITY') {
        if (this.container) {
          this.container.style.display = message.visible ? 'block' : 'none'
          this.settings.isVisible = message.visible as boolean
        }
      }
      if (message.type === 'UPDATE_POSITION') {
        this.settings.position = message.position as string
        this.setPosition(message.position as string)
      }
    })
  }

  private watchStorageChanges() {
    chrome.storage.onChanged.addListener((changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes.isVisible) {
        const visible = changes.isVisible.newValue as boolean
        if (this.container) {
          this.container.style.display = visible ? 'block' : 'none'
        }
      }
      if (changes.position) {
        this.setPosition(changes.position.newValue as string)
      }
    })
  }
}

// 确保DOM已加载
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new FloatingButton())
} else {
  new FloatingButton()
}
