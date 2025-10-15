// Temporary in-memory storage to bypass MongoDB issues
// This should be replaced with proper MongoDB connection once the auth issue is resolved

interface GAConnection {
  userId: string
  propertyId: string
  accountId: string
  accountName: string
  propertyName: string
  accessToken: string
  refreshToken: string
  tokenExpiry: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

// In-memory storage (will be lost on server restart)
const memoryStorage = new Map<string, GAConnection>()

export const memoryStorageUtils = {
  // Save GA connection
  async saveGAConnection(data: {
    userId: string
    propertyId: string
    accountId: string
    accountName: string
    propertyName: string
    accessToken: string
    refreshToken: string
    tokenExpiry?: number
  }) {
    const connection: GAConnection = {
      ...data,
      tokenExpiry: data.tokenExpiry || (Date.now() + 3600 * 1000), // 1 hour default
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    memoryStorage.set(data.userId, connection)
    console.log('✅ GA Connection saved to memory storage:', {
      userId: data.userId,
      propertyId: data.propertyId,
      accountName: data.accountName
    })
    
    return connection
  },

  // Get GA connection
  async getGAConnection(userId: string) {
    const connection = memoryStorage.get(userId)
    if (connection && connection.isActive) {
      console.log('✅ GA Connection found in memory storage:', {
        userId,
        propertyId: connection.propertyId,
        accountName: connection.accountName
      })
      return connection
    }
    
    console.log('❌ No active GA connection found for user:', userId)
    return null
  },

  // Update GA connection
  async updateGAConnection(userId: string, updates: Partial<GAConnection>) {
    const existing = memoryStorage.get(userId)
    if (existing) {
      const updated = { ...existing, ...updates, updatedAt: new Date() }
      memoryStorage.set(userId, updated)
      console.log('✅ GA Connection updated in memory storage')
      return updated
    }
    return null
  },

  // Get all connections (for debugging)
  getAllConnections() {
    return Array.from(memoryStorage.values())
  }
}
