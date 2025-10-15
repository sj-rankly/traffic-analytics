import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb/client'
import GAConnection from '@/lib/mongodb/models/ga-connection'

export async function POST() {
  try {
    console.log('Cleaning up GA connections...')
    await connectToDatabase()
    
    // Delete all GA connections
    const result = await GAConnection.deleteMany({})
    
    console.log(`Deleted ${result.deletedCount} GA connections`)
    
    return NextResponse.json({ 
      success: true, 
      message: `Deleted ${result.deletedCount} GA connections`,
      deletedCount: result.deletedCount
    })
  } catch (error) {
    console.error('Cleanup failed:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
