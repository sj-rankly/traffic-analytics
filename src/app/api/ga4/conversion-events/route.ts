import { NextRequest, NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'

export async function GET(request: NextRequest) {
  try {
    console.log('🎯 [conversion-events] Starting request')
    
    // Parse session
    let sess = await parseSession()
    if (!sess || !sess.userId || !sess.propertyId) {
      console.log('❌ [conversion-events] No valid session found')
      return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
    }

    // Ensure access token is valid
    sess = await ensureAccessToken(sess) ?? sess
    if (!sess.accessToken) {
      console.log('❌ [conversion-events] No valid access token')
      return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
    }

    console.log('✅ [conversion-events] Session found:', { 
      userId: sess.userId, 
      hasProperty: !!sess.propertyId 
    })

    // Fetch conversion events from GA4 Admin API
    const adminApiUrl = `https://analyticsadmin.googleapis.com/v1beta/${sess.propertyId}/conversionEvents`
    
    console.log('🔍 [conversion-events] Calling GA4 Admin API:', adminApiUrl)
    
    const response = await fetch(adminApiUrl, {
      headers: {
        'Authorization': `Bearer ${sess.accessToken}`,
        'Content-Type': 'application/json',
      },
    })

    console.log('🔍 [conversion-events] GA4 Admin API response status:', response.status)

    if (!response.ok) {
      const errorText = await response.text()
      console.log('❌ [conversion-events] GA4 Admin API error:', errorText)
      return NextResponse.json({ 
        error: 'GA4 Admin API error', 
        details: errorText 
      }, { status: response.status })
    }

    const data = await response.json()
    console.log('✅ [conversion-events] GA4 Admin API success:', { 
      conversionEventsCount: data.conversionEvents?.length || 0 
    })

    // Standard conversion events with correct GA4 metric names
    const standardEvents = [
      { name: 'conversions', displayName: 'Conversions', category: 'Standard' },
      { name: 'purchases', displayName: 'Purchases', category: 'E-commerce' },
      { name: 'addToCarts', displayName: 'Add to Cart', category: 'E-commerce' },
      { name: 'beginCheckouts', displayName: 'Begin Checkout', category: 'E-commerce' },
      { name: 'viewItems', displayName: 'View Item', category: 'E-commerce' },
      { name: 'searches', displayName: 'Search', category: 'Engagement' },
      { name: 'logins', displayName: 'Login', category: 'Authentication' },
      { name: 'signUps', displayName: 'Sign Up', category: 'Registration' },
      { name: 'generateLeads', displayName: 'Generate Lead', category: 'Lead Generation' },
    ]

    console.log('📋 [conversion-events] Standard events:', standardEvents.map(e => e.name))

    // Custom events from GA4 with keyEvents prefix
    const customEvents = (data.conversionEvents || []).map((event: any) => ({
      name: `keyEvents:${event.eventName}`,
      displayName: event.displayName || event.eventName,
      category: 'Custom',
      isCustom: true
    }))

    // Combine standard and custom events
    const allEvents = [
      ...standardEvents,
      ...customEvents
    ]

    console.log('✅ [conversion-events] Final events:', { 
      totalEvents: allEvents.length,
      standardEvents: standardEvents.length,
      customEvents: customEvents.length
    })

    return NextResponse.json({
      success: true,
      data: {
        events: allEvents,
        totalEvents: allEvents.length
      }
    })

  } catch (error) {
    console.error('❌ [conversion-events] Error:', error)
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
