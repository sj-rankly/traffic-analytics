import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [check-connection] Starting check')
    
    const sessionToken = request.cookies.get('rk_session')?.value
    
    if (!sessionToken) {
      console.log('❌ [check-connection] No session token found')
      return NextResponse.json({ authenticated: false, hasProperty: false })
    }

    const sessionData = JSON.parse(Buffer.from(sessionToken, 'base64').toString())
    console.log('🔍 [check-connection] Session data:', { 
      userId: sessionData.userId, 
      hasPropertyId: !!sessionData.propertyId,
      propertyId: sessionData.propertyId,
      email: sessionData.email 
    })
    
    if (!sessionData.userId) {
      console.log('❌ [check-connection] No userId in session')
      return NextResponse.json({ authenticated: false, hasProperty: false })
    }

    const result = {
      authenticated: true,
      hasProperty: Boolean(sessionData.propertyId),
      email: sessionData.email ?? null,
    }
    
    console.log('✅ [check-connection] Result:', result)
    return NextResponse.json(result)
  } catch (error) {
    console.error('❌ [check-connection] Error:', error)
    return NextResponse.json({ authenticated: false, hasProperty: false })
  }
}
