const CHAT_API = 'https://lingya-api-wtjogpjfpu.cn-beijing.fcapp.run/api/chat'

export function requestChat({ message, pet, messages, memories }) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: CHAT_API,
      method: 'POST',
      timeout: 30000,
      header: { 'content-type': 'application/json' },
      data: {
        petId: pet.petId,
        message,
        pet: {
          name: pet.name,
          ownerName: pet.ownerName,
          species: pet.species,
          trait: pet.trait,
          habit: pet.habit,
          favorite: pet.favorite,
          day: pet.day
        },
        messages: messages.slice(-12),
        memories: memories.slice(-24)
      },
      success: ({ statusCode, data }) => {
        if (statusCode >= 200 && statusCode < 300 && data?.reply) resolve(data.reply)
        else reject(new Error(data?.error || `HTTP ${statusCode}`))
      },
      fail: reject
    })
  })
}
