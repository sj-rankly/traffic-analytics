import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Refreshing Google access token...')
    
    // Use direct MongoDB connection
    const mongoose = require('mongoose')
        const mongoUri = 'mongodb+srv://tushar:Rankly@cluster0.ecjtsql.mongodb.net/traffic-analytics?retryWrites=true&w=majority&appName=Cluster0'
    
    await mongoose.connect(mongoUri, { 
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000
    })
    
    const gaConnection = await mongoose.connection.db.collection('gaconnections').findOne({
      isActive: true,
      deleted: { $ne: true },
    })

    if (!gaConnection || !gaConnection.refreshToken) {
      await mongoose.disconnect()
      return NextResponse.json({ 
        error: 'No active GA connection with refresh token found' 
      }, { status: 404 })
    }

    console.log('✅ Found GA connection with refresh token')

    // Refresh the access token using Google's token endpoint
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID || '59339793151-8vanlgkv6ehvqgu13vdfpmp6f440hval.apps.googleusercontent.com',
        client_secret: process.env.GOOGLE_CLIENT_SECRET || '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',
        refresh_token: gaConnection.refreshToken,
        grant_type: 'refresh_token',
      }),
    })

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text()
      console.error('Token refresh failed:', errorData)
      await mongoose.disconnect()
      return NextResponse.json({ 
        error: 'Failed to refresh access token',
        details: errorData
      }, { status: 400 })
    }

    const tokens = await tokenResponse.json()
    console.log('✅ Access token refreshed successfully')

    // Update the GA connection with new tokens
    const newExpiryTime = tokens.expires_in 
      ? new Date(Date.now() + tokens.expires_in * 1000)
      : new Date(Date.now() + 3599 * 1000) // Default 1 hour

    await mongoose.connection.db.collection('gaconnections').updateOne(
      { _id: gaConnection._id },
      {
        $set: {
          accessToken: tokens.access_token,
          accessTokenExpiry: newExpiryTime,
          lastDataSyncTime: new Date(),
          updatedAt: new Date()
        }
      }
    )

    console.log('✅ GA connection updated with new tokens')

    // Disconnect from MongoDB
    await mongoose.disconnect()

    return NextResponse.json({
      success: true,
      message: 'Access token refreshed successfully',
      expiresAt: newExpiryTime.toISOString()
    })

  } catch (error) {
    console.error('Error refreshing token:', error)
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
