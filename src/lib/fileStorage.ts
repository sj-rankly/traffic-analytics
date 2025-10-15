import fs from 'fs'
import path from 'path'

interface GAConnectionData {
  userId: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiry: number;
  propertyId: string;
  accountId: string;
  accountName: string;
  propertyName: string;
  isActive?: boolean;
  deleted?: boolean;
}

const STORAGE_FILE = path.join(process.cwd(), '.ga-connections.json')

export const fileStorageUtils = {
  async saveGAConnection(data: GAConnectionData): Promise<GAConnectionData> {
    try {
      let connections: Record<string, GAConnectionData> = {}
      
      // Read existing connections
      if (fs.existsSync(STORAGE_FILE)) {
        const content = fs.readFileSync(STORAGE_FILE, 'utf8')
        connections = JSON.parse(content)
      }
      
      // Save new connection
      connections[data.userId] = { ...data, isActive: true, deleted: false }
      
      // Write back to file
      fs.writeFileSync(STORAGE_FILE, JSON.stringify(connections, null, 2))
      
      console.log('✅ GA Connection saved to file storage:', {
        userId: data.userId,
        propertyId: data.propertyId,
        accountName: data.accountName,
      });
      
      return connections[data.userId]
    } catch (error) {
      console.error('Error saving to file storage:', error)
      throw error
    }
  },

  async getGAConnection(userId: string): Promise<GAConnectionData | null> {
    try {
      if (!fs.existsSync(STORAGE_FILE)) {
        return null
      }
      
      const content = fs.readFileSync(STORAGE_FILE, 'utf8')
      const connections: Record<string, GAConnectionData> = JSON.parse(content)
      
      const connection = connections[userId]
      if (connection && connection.isActive && !connection.deleted) {
        console.log('✅ GA Connection found in file storage:', {
          userId: connection.userId,
          propertyId: connection.propertyId,
          accountName: connection.accountName,
        });
        return connection
      }
      
      console.log('❌ No active GA connection found in file storage for user:', userId);
      return null
    } catch (error) {
      console.error('Error reading from file storage:', error)
      return null
    }
  },

  async updateGAConnection(userId: string, updates: Partial<GAConnectionData>): Promise<GAConnectionData | null> {
    try {
      if (!fs.existsSync(STORAGE_FILE)) {
        return null
      }
      
      const content = fs.readFileSync(STORAGE_FILE, 'utf8')
      const connections: Record<string, GAConnectionData> = JSON.parse(content)
      
      if (connections[userId]) {
        connections[userId] = { ...connections[userId], ...updates }
        fs.writeFileSync(STORAGE_FILE, JSON.stringify(connections, null, 2))
        
        console.log('🔄 GA Connection updated in file storage:', {
          userId: connections[userId].userId,
          propertyId: connections[userId].propertyId,
          accountName: connections[userId].accountName,
        });
        
        return connections[userId]
      }
      
      return null
    } catch (error) {
      console.error('Error updating file storage:', error)
      return null
    }
  },

  async deleteGAConnection(userId: string): Promise<boolean> {
    try {
      if (!fs.existsSync(STORAGE_FILE)) {
        return false
      }
      
      const content = fs.readFileSync(STORAGE_FILE, 'utf8')
      const connections: Record<string, GAConnectionData> = JSON.parse(content)
      
      if (connections[userId]) {
        delete connections[userId]
        fs.writeFileSync(STORAGE_FILE, JSON.stringify(connections, null, 2))
        console.log('🗑️ GA Connection deleted from file storage:', userId);
        return true
      }
      
      return false
    } catch (error) {
      console.error('Error deleting from file storage:', error)
      return false
    }
  },

  // For debugging/testing purposes
  _getAllConnections(): GAConnectionData[] {
    try {
      if (!fs.existsSync(STORAGE_FILE)) {
        return []
      }
      
      const content = fs.readFileSync(STORAGE_FILE, 'utf8')
      const connections: Record<string, GAConnectionData> = JSON.parse(content)
      return Object.values(connections)
    } catch (error) {
      console.error('Error getting all connections from file storage:', error)
      return []
    }
  },
};
