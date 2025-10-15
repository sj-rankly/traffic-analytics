import { NextRequest, NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb/client'
import GAConnection from '@/lib/mongodb/models/ga-connection'

export async function GET(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get('session_token')?.value
    if (!sessionToken) {
      return NextResponse.json({ error: 'No session token' }, { status: 401 })
    }

    const sessionData = JSON.parse(Buffer.from(sessionToken, 'base64').toString())
    const userId = sessionData.userId

    if (!userId) {
      return NextResponse.json({ error: 'No user ID' }, { status: 401 })
    }

    // Connect to MongoDB
    await connectToDatabase()

    // Get active GA connection with property
    const gaConnection = await GAConnection.findOne({
      userId,
      isActive: true,
      deleted: { $ne: true },
    })

    if (!gaConnection || !gaConnection.accessToken || !gaConnection.propertyId) {
      return NextResponse.json({ 
        error: 'No active GA4 connection found. Please complete setup first.' 
      }, { status: 404 })
    }

    console.log('Fetching GA4 data for property:', gaConnection.propertyId)

    // Fetch GA4 metrics using the saved property ID
    const response = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${gaConnection.propertyId}:runReport`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${gaConnection.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
          metrics: [
            { name: 'sessions' },
            { name: 'totalUsers' },
            { name: 'screenPageViews' },
            { name: 'averageSessionDuration' },
          ],
        }),
      }
    )

    if (!response.ok) {
      const errorData = await response.json()
      console.error('GA4 API error:', errorData)
      return NextResponse.json({ 
        error: 'Failed to fetch GA4 data', 
        details: errorData.error 
      }, { status: response.status })
    }

    const data = await response.json()
    console.log('GA4 Data fetched successfully')

    // Extract metrics
    const row = data.rows?.[0]?.metricValues
    const totalSessions = row?.[0]?.value || '0'
    const totalUsers = row?.[1]?.value || '0'
    const totalPageViews = row?.[2]?.value || '0'
    const avgSessionDuration = row?.[3]?.value || '0'

    return NextResponse.json({
      success: true,
      data: {
        property: {
          id: gaConnection.propertyId,
          name: gaConnection.propertyName,
          account: gaConnection.accountName,
        },
        summary: {
          totalSessions,
          totalUsers,
          totalPageViews,
          avgSessionDuration,
        },
      },
    })
  } catch (error) {
    console.error('Error in GA4 data API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
