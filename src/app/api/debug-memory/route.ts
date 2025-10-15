import { NextRequest, NextResponse } from 'next/server'
import { memoryStorageUtils } from '@/lib/memoryStorage'

export async function GET(request: NextRequest) {
  try {
    const connections = memoryStorageUtils.getAllConnections()
    
    return NextResponse.json({
      success: true,
      connections: connections,
      count: connections.length
    })
    
  } catch (error) {
    console.error('Error getting memory connections:', error)
    return NextResponse.json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
