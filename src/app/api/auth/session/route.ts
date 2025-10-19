import { NextRequest, NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [session] Starting session check')
    
    const session = await parseSession()
    if (!session) {
      console.log('❌ [session] No session found')
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    console.log('🔍 [session] Session found:', { 
      userId: session.userId, 
      hasPropertyId: !!session.propertyId,
      propertyId: session.propertyId,
      email: session.email 
    })
    
    if (!session.userId) {
      console.log('❌ [session] No userId in session')
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    // Check if session is expired
    if (session.expiresAt && Date.now() > session.expiresAt) {
      console.log('❌ [session] Session expired')
      return NextResponse.json({ authenticated: false, expired: true }, { status: 401 })
    }

    const result = {
      authenticated: true,
      hasProperty: Boolean(session.propertyId),
      user: {
        id: session.userId,
        email: session.email,
        name: session.name || '',
        picture: session.picture || ''
      },
      ga4Property: session.propertyId ? {
        accountId: session.accountId || '',
        propertyId: session.propertyId,
        accountName: session.accountName || '',
        propertyName: session.propertyName || '',
      } : null,
      expiresAt: session.expiresAt
    }
    
    console.log('✅ [session] Result:', result)
    return NextResponse.json(result)
  } catch (error) {
    console.error('❌ [session] Error:', error)
    return NextResponse.json({ authenticated: false })
  }
}
