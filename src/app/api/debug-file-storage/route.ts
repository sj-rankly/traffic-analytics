import { NextRequest, NextResponse } from 'next/server'
import { fileStorageUtils } from '@/lib/fileStorage'

export async function GET(request: NextRequest) {
  try {
    const connections = fileStorageUtils._getAllConnections()
    return NextResponse.json({ success: true, connections, count: connections.length })
  } catch (error: any) {
    console.error('Error debugging file storage:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
