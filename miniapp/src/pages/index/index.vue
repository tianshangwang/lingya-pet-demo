<script setup>
import { computed, nextTick, ref } from 'vue'
import { requestChat } from '../../services/chat.js'
import { learnMemory, loadPet, savePet } from '../../store/pet.js'

const pet = ref(loadPet())
const activeTab = ref('home')
const chatOpen = ref(false)
const input = ref('')
const pending = ref(false)
const aiMode = ref('online')
const scrollInto = ref('')

const stage = computed(() => pet.value.day >= 7 ? '森灵期' : pet.value.day >= 3 ? '芽茸期' : '初生期')
const visibleMemories = computed(() => pet.value.memories.slice(-4).reverse())
const quickPrompts = ['你能做什么？', '今天陪我聊一会儿', '我想让你记住一件事：']

function showChat(prompt = '') {
  chatOpen.value = true
  if (prompt) input.value = prompt
  scrollBottom()
}

function closeChat() { if (!pending.value) chatOpen.value = false }

function scrollBottom() {
  nextTick(() => { scrollInto.value = ''; nextTick(() => { scrollInto.value = `msg-${pet.value.messages.length}` }) })
}

function localReply(text) {
  if (/能做什么|技能/.test(text)) return `我能陪你聊天、记住你分享的偏好和故事，也会随着陪伴积累形成属于我们的记忆。`
  if (/累|难过|压力|烦/.test(text)) return `先慢一点也没关系。${pet.value.ownerName}，我在这里听你说。`
  return `这件事对你一定很重要。我听见了，也会继续了解你。`
}

async function sendMessage() {
  const text = input.value.trim()
  if (!text || pending.value) return
  pet.value.messages.push({ role: 'user', text })
  const learned = learnMemory(text, pet.value)
  pet.value.bond = Math.min(100, pet.value.bond + 2)
  input.value = ''
  pending.value = true
  savePet(pet.value)
  scrollBottom()
  try {
    const reply = await requestChat({
      message: text,
      pet: pet.value,
      messages: pet.value.messages.slice(0, -1),
      memories: pet.value.memories
    })
    pet.value.messages.push({ role: 'pet', text: reply })
    aiMode.value = 'online'
  } catch (error) {
    console.warn('Qwen unavailable', error)
    pet.value.messages.push({ role: 'pet', text: localReply(text) })
    aiMode.value = 'local'
    uni.showToast({ title: '已切换本地陪伴', icon: 'none' })
  } finally {
    pending.value = false
    pet.value.messages = pet.value.messages.slice(-24)
    savePet(pet.value)
    scrollBottom()
    if (learned) uni.showToast({ title: '已经记住了', icon: 'none' })
  }
}

function usePrompt(prompt) {
  input.value = prompt
  if (!prompt.endsWith('：')) sendMessage()
}

function interact(type) {
  const changes = {
    feed: ['今天吃得香香的，活力恢复了。', 'energy'],
    play: ['再玩一次！我最喜欢和你待在一起。', 'bond'],
    explore: ['外面的世界好大，我们去看看吧。', 'curiosity']
  }
  const [text, key] = changes[type]
  pet.value[key] = Math.min(100, pet.value[key] + 5)
  pet.value.messages.push({ role: 'pet', text })
  savePet(pet.value)
  uni.showToast({ title: text, icon: 'none' })
}
</script>

<template>
  <view class="page">
    <view class="nav-safe"></view>
    <view class="topbar">
      <view class="brand"><view class="brand-mark">芽</view><view><text class="brand-name">灵芽</text><text class="brand-sub">AI LIFE LAB</text></view></view>
      <button class="more">•••</button>
    </view>

    <view v-if="activeTab === 'home'" class="content">
      <view class="heading"><view><text class="eyebrow">相遇第 {{ pet.day }} 天</text><view><text class="pet-name">{{ pet.name }}</text><text class="stage">{{ stage }}</text></view></view><button class="growth">成长卡 ↗</button></view>

      <view class="pet-stage">
        <view class="cloud one"></view><view class="cloud two"></view>
        <button class="mood" @tap="showChat()">今天也想多了解你一点。</button>
        <view class="pet-glow"></view>
        <image class="pet-image" src="/static/rongya.png" mode="aspectFit" @tap="interact('play')" />
        <view class="ground"></view>
      </view>

      <view class="stats">
        <view class="stat"><text>羁绊</text><strong>{{ pet.bond }}</strong><view><i :style="{ width: pet.bond + '%' }"></i></view></view>
        <view class="stat"><text>活力</text><strong>{{ pet.energy }}</strong><view><i class="warm" :style="{ width: pet.energy + '%' }"></i></view></view>
        <view class="stat"><text>好奇</text><strong>{{ pet.curiosity }}</strong><view><i class="violet" :style="{ width: pet.curiosity + '%' }"></i></view></view>
      </view>

      <view class="today"><view><text class="eyebrow">TODAY</text><text class="section-title">和它做点什么</text></view><text class="streak">连续陪伴 {{ pet.day }} 天</text></view>
      <view class="actions">
        <button @tap="interact('feed')"><span>◒</span><view><b>投喂</b><small>活力 +5</small></view></button>
        <button @tap="interact('play')"><span>⌁</span><view><b>玩耍</b><small>羁绊 +5</small></view></button>
        <button @tap="interact('explore')"><span>◎</span><view><b>探索</b><small>好奇 +5</small></view></button>
        <button @tap="showChat('给我讲一个关于我们的短故事')"><span>◌</span><view><b>聊故事</b><small>千问对话</small></view></button>
      </view>
      <button class="composer" @tap="showChat()"><span>◌</span><view><b>告诉{{ pet.name }}今天发生了什么…</b><small>它会在本机记住你的回答</small></view><i>›</i></button>
    </view>

    <view v-else-if="activeTab === 'memory'" class="content subpage">
      <text class="eyebrow">LONG-TERM MEMORY</text><text class="page-title">共同记忆</text>
      <view class="memory" v-for="(memory, index) in visibleMemories" :key="memory"><span>✦</span><view><small>DAY {{ String(Math.max(1, pet.day - index)).padStart(2, '0') }}</small><text>{{ memory }}</text></view></view>
      <view v-if="!visibleMemories.length" class="empty">和它聊聊天，记忆会出现在这里。</view>
    </view>

    <view v-else class="content subpage">
      <text class="eyebrow">MY DIGITAL LIFE</text><text class="page-title">{{ pet.name }}的档案</text>
      <view class="profile-card"><image src="/static/rongya.png" mode="aspectFit"/><view><b>{{ pet.name }}</b><text>{{ pet.species }} · {{ pet.trait }}型 · {{ stage }}</text></view></view>
      <view class="platform"><b>双平台版本</b><text>当前代码可同时编译为微信和抖音小程序，聊天记录与记忆仅保存在本机。</text></view>
    </view>

    <view class="bottom-nav">
      <button :class="{ active: activeTab === 'home' }" @tap="activeTab = 'home'"><span>⌂</span><b>陪伴</b></button>
      <button :class="{ active: activeTab === 'memory' }" @tap="activeTab = 'memory'"><span>◫</span><b>记忆</b></button>
      <button :class="{ active: activeTab === 'profile' }" @tap="activeTab = 'profile'"><span>◎</span><b>我的</b></button>
    </view>

    <view v-if="chatOpen" class="backdrop" @tap="closeChat"></view>
    <view v-if="chatOpen" class="chat-sheet">
      <view class="handle"></view>
      <view class="chat-head"><view class="chat-person"><span>芽</span><view><b>{{ pet.name }}</b><small>正在认真听你说</small></view></view><view class="head-actions"><text :class="['status', aiMode]"><i></i>{{ aiMode === 'online' ? '千问在线' : '本地陪伴' }}</text><button @tap="closeChat">×</button></view></view>
      <scroll-view class="messages" scroll-y :scroll-into-view="scrollInto" :show-scrollbar="false">
        <view v-for="(message, index) in pet.messages" :id="`msg-${index + 1}`" :key="index" :class="['message-row', message.role]"><span>{{ message.role === 'pet' ? '芽' : '我' }}</span><text :class="['bubble', message.role]">{{ message.text }}</text></view>
        <view v-if="pending" :id="`msg-${pet.messages.length}`" class="message-row pet"><span>芽</span><view class="bubble pet thinking"><i></i><i></i><i></i></view></view>
      </scroll-view>
      <scroll-view class="prompts" scroll-x :show-scrollbar="false"><view class="prompt-row"><button v-for="prompt in quickPrompts" :key="prompt" @tap="usePrompt(prompt)">{{ prompt.replace('今天', '') }}</button></view></scroll-view>
      <view class="chat-form"><input v-model="input" :disabled="pending" confirm-type="send" maxlength="500" placeholder="告诉它今天发生了什么…" @confirm="sendMessage"/><button :disabled="pending" @tap="sendMessage">{{ pending ? '思考中' : '发送' }}</button></view>
      <text class="disclaimer">AI 可能出错，重要信息请自行确认</text>
    </view>
  </view>
</template>

<style scoped>
.page { min-height: 100vh; padding-bottom: calc(150rpx + env(safe-area-inset-bottom)); background: radial-gradient(circle at 5% 10%, #f8dfcc 0, transparent 38%), radial-gradient(circle at 95% 35%, #d9ece0 0, transparent 40%), #f4f5ef; }
.nav-safe { height: var(--status-bar-height); }
.topbar, .content { width: 100%; max-width: 900rpx; margin: 0 auto; padding-left: 36rpx; padding-right: 36rpx; }
.topbar { height: 130rpx; display: flex; align-items: center; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 18rpx; }.brand-mark { width: 76rpx; height: 76rpx; display: flex; align-items: center; justify-content: center; color: white; border-radius: 24rpx; background: #18352c; font-size: 32rpx; font-weight: 800; }.brand-name,.brand-sub { display: block; }.brand-name { font-size: 30rpx; font-weight: 800; letter-spacing: 8rpx; }.brand-sub { margin-top: 4rpx; color: #728078; font-size: 16rpx; letter-spacing: 6rpx; }.more { width: 76rpx; height: 76rpx; padding: 0; border: 1rpx solid rgba(24,53,44,.1); border-radius: 24rpx; background: rgba(255,255,255,.55); font-size: 28rpx; }
.heading { display: flex; align-items: flex-end; justify-content: space-between; margin: 44rpx 0 26rpx; }.eyebrow { display: block; color: #26725a; font-size: 20rpx; font-weight: 800; letter-spacing: 5rpx; }.pet-name { font-size: 60rpx; font-weight: 800; letter-spacing: -3rpx; }.stage { margin-left: 18rpx; padding: 8rpx 15rpx; color: #26725a; border-radius: 99rpx; background: rgba(159,208,181,.25); font-size: 20rpx; font-weight: 700; }.growth { margin: 0 0 4rpx; padding: 20rpx 24rpx; border: 1rpx solid rgba(24,53,44,.1); border-radius: 22rpx; background: rgba(255,255,255,.66); font-size: 22rpx; }
.pet-stage { height: 690rpx; position: relative; overflow: hidden; border-radius: 58rpx; background: linear-gradient(180deg,#dcecdf,#f4e4cf 82%); box-shadow: 0 35rpx 80rpx rgba(35,72,57,.14); }.cloud { position: absolute; border-radius: 50%; background: rgba(255,255,255,.55); }.cloud.one { width: 120rpx; height: 40rpx; top: 120rpx; left: 70rpx; }.cloud.two { width: 180rpx; height: 55rpx; top: 170rpx; right: 55rpx; }.mood { position: absolute; z-index: 4; top: 38rpx; left: 38rpx; max-width: 470rpx; padding: 20rpx 25rpx; text-align: left; border-radius: 28rpx 28rpx 28rpx 8rpx; background: rgba(255,255,255,.78); font-size: 24rpx; }.pet-glow { position: absolute; width: 500rpx; height: 500rpx; top: 150rpx; left: 50%; transform: translateX(-50%); border-radius: 50%; background: rgba(255,248,208,.55); }.pet-image { position: absolute; z-index: 2; width: 560rpx; height: 560rpx; left: 50%; bottom: 55rpx; transform: translateX(-50%); }.ground { position: absolute; width: 110%; height: 180rpx; bottom: -70rpx; left: -5%; border-radius: 50% 50% 0 0; background: rgba(209,198,157,.55); }
.stats { position: relative; z-index: 3; display: grid; grid-template-columns: repeat(3,1fr); gap: 16rpx; margin: -42rpx 22rpx 70rpx; }.stat { padding: 25rpx 22rpx; border: 1rpx solid rgba(24,53,44,.09); border-radius: 28rpx; background: rgba(255,255,252,.92); box-shadow: 0 20rpx 40rpx rgba(35,72,57,.09); }.stat text,.stat strong { display: block; }.stat text { color: #728078; font-size: 20rpx; }.stat strong { margin: 8rpx 0 15rpx; font-size: 42rpx; }.stat view { height: 7rpx; overflow: hidden; border-radius: 99rpx; background: rgba(38,114,90,.1); }.stat i { display: block; height: 100%; border-radius: inherit; background: #26725a; }.stat i.warm { background: #f28a6d; }.stat i.violet { background: #9684c1; }
.today { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 24rpx; }.section-title,.page-title { display: block; margin-top: 12rpx; font-size: 40rpx; font-weight: 800; }.streak { color: #728078; font-size: 22rpx; }.actions { display: grid; grid-template-columns: 1fr 1fr; gap: 18rpx; }.actions button { display: flex; align-items: center; gap: 22rpx; min-height: 130rpx; padding: 22rpx; text-align: left; border: 1rpx solid rgba(24,53,44,.09); border-radius: 30rpx; background: rgba(255,255,255,.84); }.actions span { width: 72rpx; height: 72rpx; display: flex; align-items: center; justify-content: center; border-radius: 24rpx; color: #26725a; background: rgba(159,208,181,.22); font-size: 32rpx; }.actions b,.actions small { display: block; }.actions b { font-size: 26rpx; }.actions small { margin-top: 6rpx; color: #728078; font-size: 20rpx; }.composer { width: 100%; display: flex; align-items: center; gap: 18rpx; margin-top: 25rpx; padding: 25rpx; text-align: left; border-radius: 30rpx; color: white; background: #18352c; }.composer > span { font-size: 36rpx; }.composer view { flex: 1; }.composer b,.composer small { display: block; }.composer b { font-size: 24rpx; }.composer small { margin-top: 5rpx; color: rgba(255,255,255,.6); font-size: 19rpx; }.composer i { font-style: normal; font-size: 36rpx; }
.subpage { padding-top: 60rpx; }.page-title { margin-bottom: 40rpx; font-size: 52rpx; }.memory { display: flex; gap: 22rpx; margin-bottom: 18rpx; padding: 28rpx; border-radius: 28rpx; background: rgba(255,255,255,.82); }.memory > span { color: #26725a; }.memory small,.memory text { display: block; }.memory small { color: #728078; font-size: 17rpx; }.memory text { margin-top: 8rpx; font-size: 25rpx; line-height: 1.6; }.empty,.platform { padding: 35rpx; color: #728078; border-radius: 30rpx; background: rgba(255,255,255,.7); font-size: 24rpx; line-height: 1.7; }.profile-card { display: flex; align-items: center; gap: 28rpx; padding: 28rpx; margin-bottom: 24rpx; border-radius: 34rpx; background: linear-gradient(135deg,#dcecdf,#f4e4cf); }.profile-card image { width: 150rpx; height: 150rpx; }.profile-card b,.profile-card text { display: block; }.profile-card b { font-size: 36rpx; }.profile-card text { margin-top: 10rpx; color: #728078; font-size: 22rpx; }.platform b,.platform text { display: block; }.platform b { color: #18352c; margin-bottom: 10rpx; }
.bottom-nav { position: fixed; z-index: 10; bottom: 0; left: 50%; transform: translateX(-50%); width: min(100%,900rpx); height: calc(120rpx + env(safe-area-inset-bottom)); padding: 12rpx 30rpx env(safe-area-inset-bottom); display: grid; grid-template-columns: repeat(3,1fr); border-radius: 36rpx 36rpx 0 0; background: rgba(24,53,44,.96); box-shadow: 0 -20rpx 60rpx rgba(24,53,44,.18); }.bottom-nav button { padding: 8rpx; color: rgba(255,255,255,.48); background: transparent; }.bottom-nav button.active { color: #18352c; border-radius: 28rpx; background: #f8f4ec; }.bottom-nav span,.bottom-nav b { display: block; }.bottom-nav span { font-size: 34rpx; }.bottom-nav b { margin-top: 3rpx; font-size: 19rpx; }
.backdrop { position: fixed; z-index: 20; inset: 0; background: rgba(20,31,26,.5); }.chat-sheet { position: fixed; z-index: 21; bottom: 0; left: 0; right: 0; height: 88vh; padding: 14rpx 28rpx calc(18rpx + env(safe-area-inset-bottom)); display: flex; flex-direction: column; border-radius: 48rpx 48rpx 0 0; background: #f8f4ec; }.handle { width: 70rpx; height: 8rpx; margin: 0 auto 24rpx; border-radius: 9rpx; background: rgba(24,53,44,.15); }.chat-head,.chat-person,.head-actions { display: flex; align-items: center; }.chat-head { justify-content: space-between; padding-bottom: 22rpx; border-bottom: 1rpx solid rgba(24,53,44,.1); }.chat-person,.head-actions { gap: 15rpx; }.chat-person > span,.message-row > span { display: flex; align-items: center; justify-content: center; color: white; background: #18352c; font-weight: 800; }.chat-person > span { width: 68rpx; height: 68rpx; border-radius: 23rpx; }.chat-person b,.chat-person small { display: block; }.chat-person b { font-size: 27rpx; }.chat-person small { margin-top: 5rpx; color: #728078; font-size: 18rpx; }.status { display: flex; align-items: center; gap: 8rpx; padding: 10rpx 14rpx; border-radius: 99rpx; color: #26725a; background: rgba(159,208,181,.2); font-size: 17rpx; }.status i { width: 10rpx; height: 10rpx; border-radius: 50%; background: #35a475; }.status.local { color: #8b6d2b; background: rgba(232,182,93,.2); }.head-actions button { width: 62rpx; height: 62rpx; padding: 0; border-radius: 20rpx; background: rgba(24,53,44,.07); font-size: 38rpx; }.messages { flex: 1; min-height: 0; padding: 28rpx 0; }.message-row { width: 100%; display: flex; align-items: flex-end; gap: 12rpx; margin-bottom: 22rpx; }.message-row.user { flex-direction: row-reverse; }.message-row > span { width: 44rpx; height: 44rpx; flex: 0 0 auto; border-radius: 15rpx; font-size: 16rpx; }.message-row.user > span { color: #18352c; background: rgba(24,53,44,.09); }.bubble { max-width: 78%; padding: 20rpx 24rpx; border-radius: 30rpx; font-size: 26rpx; line-height: 1.65; }.bubble.pet { border-radius: 9rpx 30rpx 30rpx 30rpx; background: white; }.bubble.user { color: white; border-radius: 30rpx 9rpx 30rpx 30rpx; background: #18352c; }.thinking { display: flex; gap: 8rpx; }.thinking i { width: 9rpx; height: 9rpx; border-radius: 50%; background: #728078; }.prompts { flex: 0 0 70rpx; white-space: nowrap; }.prompt-row { display: flex; gap: 12rpx; }.prompt-row button { flex: 0 0 auto; padding: 11rpx 18rpx; border: 1rpx solid rgba(24,53,44,.1); border-radius: 99rpx; color: #728078; background: white; font-size: 19rpx; }.chat-form { display: flex; gap: 12rpx; padding: 10rpx; border: 1rpx solid rgba(38,114,90,.25); border-radius: 30rpx; background: white; }.chat-form input { flex: 1; height: 78rpx; padding: 0 17rpx; font-size: 25rpx; }.chat-form button { width: 130rpx; height: 78rpx; padding: 0; border-radius: 23rpx; color: white; background: #26725a; font-size: 23rpx; font-weight: 700; }.chat-form button[disabled] { opacity: .55; }.disclaimer { margin-top: 10rpx; color: #9aa39e; text-align: center; font-size: 15rpx; }
</style>
