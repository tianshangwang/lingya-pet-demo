const STORAGE_KEY = 'lingya-miniapp-v1'

export function createDefaultPet() {
  return {
    petId: `pet-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: '绒芽', ownerName: '主人', species: '原创生命', trait: '温柔',
    habit: '喜欢认真听你说话', favorite: '一起探索新鲜事', day: 1,
    bond: 12, energy: 72, curiosity: 42,
    memories: ['我们在灵芽相遇了'],
    messages: [{ role: 'pet', text: '谢谢你把我孵化出来。今天想和我聊点什么？' }]
  }
}

export function loadPet() {
  try { return { ...createDefaultPet(), ...(uni.getStorageSync(STORAGE_KEY) || {}) } }
  catch { return createDefaultPet() }
}

export function savePet(pet) {
  uni.setStorageSync(STORAGE_KEY, JSON.parse(JSON.stringify(pet)))
}

export function learnMemory(text, pet) {
  const rules = [
    [/我喜欢(.{1,18})/, match => `${pet.ownerName}喜欢${match[1]}`],
    [/我今天(.{1,28})/, match => `${pet.ownerName}今天${match[1]}`],
    [/我的生日是(.{1,12})/, match => `${pet.ownerName}的生日是${match[1]}`],
    [/我害怕(.{1,18})/, match => `${pet.ownerName}害怕${match[1]}`],
    [/(?:它|他|她)喜欢(.{1,18})/, match => `${pet.name}喜欢${match[1]}`]
  ]
  for (const [pattern, format] of rules) {
    const match = text.match(pattern)
    if (!match) continue
    const memory = format(match).replace(/[。！!？?]$/, '')
    if (!pet.memories.includes(memory)) pet.memories.push(memory)
    return memory
  }
  return ''
}
