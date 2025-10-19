import { NextRequest, NextResponse } from 'next/server'
import { parseSession, clearSession } from '@/lib/session'

export async function POST(request: NextRequest) {
  try {
    console.log('🔌 [disconnect] Starting disconnect process')
    
    // Parse session to get user info
    const session = await parseSession()
    if (!session) {
      console.log('❌ [disconnect] No session found')
      return NextResponse.json({ error: 'No active session' }, { status: 401 })
    }
    
    console.log('✅ [disconnect] Session found:', { userId: session.userId })
    
    // Clear session data
    try {
      await clearSession()
      console.log('✅ [disconnect] Session cleared successfully')
    } catch (clearError) {
      console.error('❌ [disconnect] Error clearing session:', clearError)
      return NextResponse.json({ 
        error: 'Failed to clear session',
        details: clearError instanceof Error ? clearError.message : 'Unknown error'
      }, { status: 500 })
    }
    
    console.log('✅ [disconnect] Disconnect successful')
    
    return NextResponse.json({ 
      success: true, 
      message: 'Disconnected successfully' 
    })
    
  } catch (error) {
    console.error('❌ [disconnect] Error:', error)
    return NextResponse.json({ 
      error: 'Failed to disconnect',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}