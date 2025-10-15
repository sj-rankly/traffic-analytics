import { NextResponse } from 'next/server'
import { clearSession, parseSession } from '@/lib/session'
import { connectToDatabase } from '@/lib/mongodb/client'
import GAConnection from '@/lib/mongodb/models/ga-connection'

export async function POST() {
  // Get current session to mark MongoDB connection as inactive
  try {
    const sess = await parseSession()
    if (sess?.userId) {
      await connectToDatabase()
      
      // Mark connection as inactive instead of deleting
      await GAConnection.updateMany(
        { userId: sess.userId, deleted: { $ne: true } },
        { isActive: false }
      )
      
      console.log('✅ Marked GA connection as inactive for user:', sess.userId)
    }
  } catch (error) {
    console.error('⚠️ Error updating MongoDB on disconnect:', error)
  }
  
  // Clear session cookie
  await clearSession()
  
  return NextResponse.json({ ok: true })
}