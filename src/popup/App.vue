<template>
  <div class="popup-container">
    <!-- Header -->
    <div class="popup-header">
      <div class="logo-area">
        <div class="logo-icon">🐰</div>
        <div class="logo-text">
          <span class="logo-title">BoBo Rabbit</span>
          <span class="logo-subtitle">百度快跳插件</span>
        </div>
      </div>
      <el-tag :type="buttonStore.isVisible ? 'success' : 'danger'" size="small" round>
        {{ buttonStore.isVisible ? '已启用' : '已禁用' }}
      </el-tag>
    </div>

    <!-- Main Control -->
    <div class="control-section">
      <div class="control-card">
        <div class="control-info">
          <el-icon class="control-icon" :class="{ active: buttonStore.isVisible }">
            <Pointer />
          </el-icon>
          <div class="control-text">
            <span class="control-label">悬浮按钮</span>
            <span class="control-desc">显示/隐藏页面悬浮按钮</span>
          </div>
        </div>
        <el-switch
          v-model="buttonStore.isVisible"
          size="large"
          active-color="#4285f4"
          @change="handleVisibilityChange"
        />
      </div>
    </div>

    <!-- Position Selector -->
    <div class="position-section">
      <div class="section-title">
        <el-icon><Location /></el-icon>
        按钮位置
      </div>
      <div class="position-grid">
        <div
          v-for="pos in positions"
          :key="pos.value"
          class="position-item"
          :class="{ selected: buttonStore.position === pos.value }"
          @click="handlePositionChange(pos.value)"
        >
          <el-icon><component :is="pos.icon" /></el-icon>
          <span>{{ pos.label }}</span>
        </div>
      </div>
    </div>

    <!-- Quick Action -->
    <div class="action-section">
      <el-button
        type="primary"
        size="large"
        class="baidu-btn"
        @click="openBaidu"
      >
        <el-icon><Search /></el-icon>
        立即跳转百度
      </el-button>
    </div>

    <!-- Stats -->
    <div class="stats-section">
      <div class="stat-item">
        <span class="stat-value">{{ buttonStore.clickCount }}</span>
        <span class="stat-label">总点击次数</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-item">
        <span class="stat-value">v1.0.0</span>
        <span class="stat-label">当前版本</span>
      </div>
    </div>

    <!-- Footer -->
    <div class="popup-footer">
      <span>Made with ❤️ by BoBo Rabbit</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useButtonStore } from '../stores/buttonStore'
import { Pointer, Location, Search } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const buttonStore = useButtonStore()

const positions = [
  { value: 'top-left', label: '左上', icon: 'TopLeft' },
  { value: 'top-right', label: '右上', icon: 'TopRight' },
  { value: 'bottom-left', label: '左下', icon: 'BottomLeft' },
  { value: 'bottom-right', label: '右下', icon: 'BottomRight' },
]

onMounted(async () => {
  await buttonStore.loadSettings()
})

const handleVisibilityChange = async (val: boolean) => {
  await buttonStore.saveSettings()
  // 通知content script
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (tab.id) {
    chrome.tabs.sendMessage(tab.id, {
      type: 'TOGGLE_VISIBILITY',
      visible: val,
    }).catch(() => {
      // tab可能没有content script
    })
  }
  ElMessage({
    message: val ? '悬浮按钮已显示' : '悬浮按钮已隐藏',
    type: val ? 'success' : 'info',
    duration: 1500,
  })
}

const handlePositionChange = async (pos: string) => {
  buttonStore.position = pos
  await buttonStore.saveSettings()
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (tab.id) {
    chrome.tabs.sendMessage(tab.id, {
      type: 'UPDATE_POSITION',
      position: pos,
    }).catch(() => {})
  }
}

const openBaidu = () => {
  chrome.tabs.create({ url: 'https://www.baidu.com' })
}
</script>

<style scoped>
.popup-container {
  width: 320px;
  min-height: 420px;
  background: linear-gradient(135deg, #0f0f23 0%, #1a1a3e 50%, #0d1b2a 100%);
  color: #fff;
  font-family: 'Segoe UI', system-ui, sans-serif;
  padding: 0;
  overflow: hidden;
  position: relative;
}

.popup-container::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle at 30% 20%, rgba(66, 133, 244, 0.1) 0%, transparent 50%),
              radial-gradient(circle at 70% 80%, rgba(234, 67, 53, 0.08) 0%, transparent 50%);
  pointer-events: none;
}

/* Header */
.popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px 14px;
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo-icon {
  font-size: 28px;
  animation: bounce 2s infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

.logo-text {
  display: flex;
  flex-direction: column;
}

.logo-title {
  font-size: 15px;
  font-weight: 700;
  background: linear-gradient(90deg, #4285f4, #ea4335, #fbbc05, #34a853);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 0.5px;
}

.logo-subtitle {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
  margin-top: 1px;
}

/* Control Section */
.control-section {
  padding: 16px 20px;
}

.control-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  padding: 14px 16px;
  transition: all 0.3s ease;
}

.control-card:hover {
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(66, 133, 244, 0.4);
}

.control-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.control-icon {
  font-size: 22px;
  color: rgba(255, 255, 255, 0.4);
  transition: all 0.3s ease;
}

.control-icon.active {
  color: #4285f4;
  filter: drop-shadow(0 0 8px rgba(66, 133, 244, 0.6));
}

.control-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.control-label {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
}

.control-desc {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

/* Position Section */
.position-section {
  padding: 0 20px 16px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.5);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  margin-bottom: 10px;
}

.position-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.position-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
}

.position-item:hover {
  background: rgba(66, 133, 244, 0.15);
  border-color: rgba(66, 133, 244, 0.4);
  color: #4285f4;
}

.position-item.selected {
  background: rgba(66, 133, 244, 0.2);
  border-color: #4285f4;
  color: #4285f4;
  box-shadow: 0 0 12px rgba(66, 133, 244, 0.3);
}

.position-item .el-icon {
  font-size: 16px;
}

/* Action Section */
.action-section {
  padding: 0 20px 16px;
}

.baidu-btn {
  width: 100%;
  height: 44px;
  background: linear-gradient(135deg, #4285f4, #1a73e8);
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.5px;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(66, 133, 244, 0.4);
}

.baidu-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(66, 133, 244, 0.6);
}

.baidu-btn:active {
  transform: translateY(0);
}

/* Stats */
.stats-section {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 12px 20px;
  background: rgba(255, 255, 255, 0.03);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.stat-value {
  font-size: 18px;
  font-weight: 700;
  color: #4285f4;
}

.stat-label {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.35);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-divider {
  width: 1px;
  height: 30px;
  background: rgba(255, 255, 255, 0.1);
  margin: 0 16px;
}

/* Footer */
.popup-footer {
  padding: 10px 20px;
  text-align: center;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.25);
}
</style>
