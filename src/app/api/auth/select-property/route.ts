import { NextRequest, NextResponse } from 'next/server'
import { parseSession, writeSession } from '@/lib/session'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { propertyId, accountId, propertyName, accountName } = body

    if (!propertyId || !accountId) {
      return NextResponse.json({ error: 'Missing propertyId or accountId' }, { status: 400 })
    }

    // Get current session
    const session = await parseSession()
    if (!session) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    // Update session with property selection
    const updatedSession = {
      ...session,
      propertyId,
      accountId,
      propertyName: propertyName || '',
      accountName: accountName || '',
      isActive: true
    }

    // Save updated session
    await writeSession(updatedSession)

    // Also update MongoDB if connection exists
    try {
      const { connectToDatabase } = await import('@/lib/mongodb/client')
      const GAConnection = (await import('@/lib/mongodb/models/ga-connection')).default
      
      await connectToDatabase()
      
      await GAConnection.findOneAndUpdate(
        { userId: session.userId, deleted: { $ne: true } },
        {
          propertyId,
          accountId,
          isActive: true,
          updatedAt: new Date()
        }
      )
      
      console.log('✅ Updated GA connection with property selection:', { userId: session.userId, propertyId })
    } catch (mongoError) {
      console.error('⚠️ MongoDB update failed (session only):', mongoError)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error selecting property:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}