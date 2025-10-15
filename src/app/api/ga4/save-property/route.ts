import { NextRequest, NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb/client'
import GAConnection from '@/lib/mongodb/models/ga-connection'
import { fileStorageUtils } from '@/lib/fileStorage'

export async function POST(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get('session_token')?.value
    if (!sessionToken) {
      return NextResponse.json({ error: 'No session token' }, { status: 401 })
    }

    const sessionData = JSON.parse(Buffer.from(sessionToken, 'base64').toString())
    const userId = sessionData.userId

    if (!userId) {
      return NextResponse.json({ error: 'No user ID' }, { status: 401 })
    }

    const body = await request.json()
    const { accountId, propertyId } = body

    if (!accountId || !propertyId) {
      return NextResponse.json({ error: 'Missing accountId or propertyId' }, { status: 400 })
    }

    // Try to connect to MongoDB, but fallback to memory storage if it fails
    let gaConnection = null
    try {
      await connectToDatabase()
      gaConnection = await GAConnection.findOne({
        userId,
        deleted: { $ne: true },
      })
    } catch (mongoError: any) {
      console.log('MongoDB connection failed, trying memory storage:', mongoError.message)
              // Try file storage as fallback
              gaConnection = await fileStorageUtils.getGAConnection(userId)
      
      if (!gaConnection) {
        // Use session data as final fallback
        gaConnection = {
          accessToken: sessionData.accessToken
        }
      }
    }

    if (!gaConnection || !gaConnection.accessToken) {
      return NextResponse.json({ error: 'No GA connection found' }, { status: 404 })
    }

    // Fetch account summaries to get names
    const accountsResponse = await fetch(
      'https://analyticsadmin.googleapis.com/v1beta/accountSummaries',
      {
        headers: {
          'Authorization': `Bearer ${gaConnection.accessToken}`,
        },
      }
    )

    if (!accountsResponse.ok) {
      console.error('Failed to fetch accounts for name lookup:', await accountsResponse.text())
      return NextResponse.json({ error: 'Failed to verify account and property' }, { status: 500 })
    }

    const accountsData = await accountsResponse.json()
    
    // Find account and property names
    let accountName = ''
    let propertyName = ''

    for (const account of accountsData.accountSummaries || []) {
      const currentAccountId = account.account?.split('/')[1]
      if (currentAccountId === accountId) {
        accountName = account.displayName
        for (const property of account.propertySummaries || []) {
          const currentPropertyId = property.property?.split('/')[1]
          if (currentPropertyId === propertyId) {
            propertyName = property.displayName
            break
          }
        }
        break
      }
    }

    if (!accountName || !propertyName) {
      return NextResponse.json({ error: 'Account or property not found' }, { status: 404 })
    }

    // Try to update GA connection with selected property (if MongoDB is available)
    let updatedConnection = null
    try {
      updatedConnection = await GAConnection.findOneAndUpdate(
        {
          userId,
          deleted: { $ne: true },
        },
        {
          accountId,
          propertyId,
          accountName,
          propertyName,
          isActive: true, // Now the connection is active!
        },
        {
          new: true,
        }
      )
    } catch (mongoError: any) {
      console.log('MongoDB update failed, saving to memory storage:', mongoError.message)
      
              // Save to file storage as fallback
              updatedConnection = await fileStorageUtils.saveGAConnection({
        userId,
        propertyId,
        accountId,
        accountName,
        propertyName,
        accessToken: gaConnection.accessToken,
        refreshToken: gaConnection.refreshToken || '',
        tokenExpiry: gaConnection.tokenExpiry || Date.now() + 3600 * 1000
      })
    }

    console.log('GA property saved:', { 
      userId, 
      accountId, 
      propertyId, 
      accountName, 
      propertyName 
    })

    // Update session with propertyId
    const updatedSessionData = {
      ...sessionData,
      propertyId,
      accountId,
      accountName,
      propertyName
    }
    
    const updatedSessionToken = Buffer.from(JSON.stringify(updatedSessionData)).toString('base64')

    const response = NextResponse.json({
      success: true,
      data: {
        accountId: updatedConnection.accountId,
        propertyId: updatedConnection.propertyId,
        accountName: updatedConnection.accountName,
        propertyName: updatedConnection.propertyName,
      },
    })

    // Set updated session cookie
    response.cookies.set('session_token', updatedSessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    })

    return response
  } catch (error) {
    console.error('Error in save-property API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

