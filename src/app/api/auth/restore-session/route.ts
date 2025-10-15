import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Restoring session from MongoDB...')
    
    // Use direct MongoDB connection that we know works
    const mongoose = require('mongoose')
     const mongoUri = 'mongodb+srv://tushar:Rankly@cluster0.ecjtsql.mongodb.net/traffic-analytics?retryWrites=true&w=majority&appName=Cluster0'
    
    try {
      await mongoose.connect(mongoUri, { 
        bufferCommands: false,
        serverSelectionTimeoutMS: 5000
      })
      console.log('✅ Connected to MongoDB successfully')
    } catch (dbError) {
      console.error('❌ MongoDB connection failed:', dbError)
      return NextResponse.json({ 
        error: 'Database connection failed',
        details: dbError instanceof Error ? dbError.message : 'Unknown error'
      }, { status: 500 })
    }

    let gaConnection
    try {
      gaConnection = await mongoose.connection.db.collection('gaconnections').findOne({
        isActive: true,
        deleted: { $ne: true },
      })
      console.log('🔍 GA Connection query result:', gaConnection ? 'Found' : 'Not found')
    } catch (queryError) {
      console.error('❌ GA Connection query failed:', queryError)
      return NextResponse.json({ 
        error: 'Database query failed',
        details: queryError instanceof Error ? queryError.message : 'Unknown error'
      }, { status: 500 })
    }

    if (!gaConnection) {
      console.log('❌ No active GA connection found in database')
      return NextResponse.json({ 
        error: 'No active GA connection found in database' 
      }, { status: 404 })
    }

    console.log('✅ Found active GA connection:', {
      userId: gaConnection.userId,
      email: gaConnection.email,
      propertyId: gaConnection.propertyId
    })

    // Create a new session token with the MongoDB data
    const sessionData = {
      userId: gaConnection.userId,
      email: gaConnection.email,
      name: gaConnection.name || 'User',
      picture: gaConnection.picture || '',
      gaConnectionId: gaConnection._id.toString(),
      accessToken: gaConnection.accessToken,
      propertyId: gaConnection.propertyId,
      accountId: gaConnection.accountId,
      accountName: gaConnection.accountName,
      propertyName: gaConnection.propertyName,
      expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
    }
    
    const sessionToken = Buffer.from(JSON.stringify(sessionData)).toString('base64')

    const response = NextResponse.json({
      success: true,
      message: 'Session restored successfully',
      user: {
        id: gaConnection.userId,
        email: gaConnection.email,
        name: gaConnection.name || 'User'
      },
      ga4Property: {
        accountId: gaConnection.accountId,
        propertyId: gaConnection.propertyId,
        accountName: gaConnection.accountName,
        propertyName: gaConnection.propertyName,
      }
    })

    // Set the session cookie
    response.cookies.set('session_token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    })

    // Disconnect from MongoDB
    await mongoose.disconnect()

    return response
  } catch (error) {
    console.error('Error restoring session:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
