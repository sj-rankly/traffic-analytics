import { NextResponse } from 'next/server'
import { parseSession, writeSession } from '@/lib/session'
import { connectToDatabase } from '@/lib/mongodb/client'
import GAConnection from '@/lib/mongodb/models/ga-connection'

export async function POST(req: Request) {
  console.log('🔧 [select-property] Starting property selection')
  
  const sess = await parseSession()
  if (!sess) {
    console.error('❌ [select-property] No session found')
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  }

  const { property, accountId, accountName, propertyName } = await req.json()
  console.log('🔧 [select-property] Received:', { property, accountId, accountName, propertyName })
  
  // Support both formats: "properties/417960995" or just "417960995"
  const propertyId = property?.startsWith('properties/') 
    ? property 
    : `properties/${property}`

  if (!property) {
    console.error('❌ [select-property] No property provided')
    return NextResponse.json({ error: 'INVALID_PROPERTY' }, { status: 400 })
  }

  // Update MongoDB to set isActive=true and save property info
  try {
    await connectToDatabase()
    
    const updated = await GAConnection.findOneAndUpdate(
      {
        userId: sess.userId,
        deleted: { $ne: true }
      },
      {
        propertyId,
        accountId,
        accountName,
        propertyName,
        isActive: true, // NOW it's active!
      },
      { new: true }
    )

    if (updated) {
      console.log('✅ [select-property] Updated MongoDB:', {
        userId: sess.userId,
        propertyId,
        isActive: true
      })
    } else {
      console.warn('⚠️ [select-property] No MongoDB record found to update')
    }
  } catch (mongoError) {
    console.error('❌ [select-property] MongoDB update failed:', mongoError)
  }

  // Update session
  const updatedSession = { 
    ...sess, 
    propertyId,
    accountId,
    accountName,
    propertyName
  }
  
  console.log('🔧 [select-property] Updating session with:', { propertyId, accountId })
  await writeSession(updatedSession)
  console.log('✅ [select-property] Session updated successfully')
  
  return NextResponse.json({ ok: true })
}
