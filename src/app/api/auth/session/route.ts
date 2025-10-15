import { NextRequest, NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb/client'
import GAConnection from '@/lib/mongodb/models/ga-connection'
import { memoryStorageUtils } from '@/lib/memoryStorage'

export async function GET(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get('session_token')?.value
    
    if (!sessionToken) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    try {
      const sessionData = JSON.parse(Buffer.from(sessionToken, 'base64').toString())
      
      // Check if session is expired
      if (sessionData.expiresAt && Date.now() > sessionData.expiresAt) {
        return NextResponse.json({ authenticated: false, expired: true }, { status: 401 })
      }

      // Try MongoDB first, fallback to memory storage
      let gaConnection = null
      
      try {
        // Use direct MongoDB connection with fresh connection each time
        const mongoose = require('mongoose')
                const mongoUri = 'mongodb+srv://tushar:Rankly@cluster0.ecjtsql.mongodb.net/traffic-analytics?retryWrites=true&w=majority&appName=Cluster0'
        
        // Force new connection
        if (mongoose.connection.readyState !== 0) {
          await mongoose.disconnect()
        }
        
        await mongoose.connect(mongoUri, { 
          bufferCommands: false,
          serverSelectionTimeoutMS: 10000
        })
        
        console.log('🔍 Session API - Looking for GA connection:', {
          userId: sessionData.userId,
          isActive: true,
          deleted: { $ne: true }
        })
        
        gaConnection = await mongoose.connection.db.collection('gaconnections').findOne({
          userId: sessionData.userId,
          isActive: true,
          deleted: { $ne: true },
        })

        console.log('🔍 Session API - Found GA connection:', gaConnection ? {
          userId: gaConnection.userId,
          isActive: gaConnection.isActive,
          deleted: gaConnection.deleted,
        propertyId: gaConnection.propertyId
        } : 'null')
        
      } catch (mongoError) {
        console.log('⚠️ Session API - MongoDB connection failed, trying memory storage:', mongoError)
        
        // Fallback to memory storage
        gaConnection = await memoryStorageUtils.getGAConnection(sessionData.userId)
        
        console.log('🔍 Session API - Memory storage GA connection:', gaConnection ? {
          userId: gaConnection.userId,
          isActive: gaConnection.isActive,
          propertyId: gaConnection.propertyId
        } : 'null')
      }

      if (!gaConnection) {
        console.log('❌ Session API - No active GA connection found')
        return NextResponse.json({ 
          authenticated: false,
          needsSetup: true,
        }, { status: 401 })
      }

      // Disconnect from MongoDB
      await mongoose.disconnect()

      // User is fully authenticated and has active GA4 connection
      return NextResponse.json({ 
        authenticated: true, 
        user: {
          id: sessionData.userId,
          email: sessionData.email,
          name: sessionData.name,
          picture: sessionData.picture || ''
        },
        ga4Property: {
          accountId: gaConnection.accountId,
          propertyId: gaConnection.propertyId,
          accountName: gaConnection.accountName,
          propertyName: gaConnection.propertyName,
        },
        expiresAt: sessionData.expiresAt
      })
    } catch (error) {
      console.error('Error parsing session token:', error)
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }
  } catch (error) {
    console.error('Error in session API:', error)
    return NextResponse.json({ authenticated: false, error: 'Internal server error' }, { status: 500 })
  }
}
