import { NextRequest, NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'

export async function GET(request: NextRequest) {
  try {
    // Get session data
    const session = await parseSession()
    if (!session) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!session.accessToken) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 })
    }

    // Use the correct accountSummaries endpoint (like the working list-properties route)
    const response = await fetch('https://analyticsadmin.googleapis.com/v1beta/accountSummaries', {
      headers: { 
        'Authorization': `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('GA4 accountSummaries API error:', response.status, errorText)
      return NextResponse.json({ error: 'Failed to fetch account summaries' }, { status: 500 })
    }

    const data = await response.json()
    console.log('GA4 accountSummaries:', data)
    
    // Flatten properties from accountSummaries (same logic as list-properties)
    const properties = (data.accountSummaries ?? []).flatMap((account: any) =>
      (account.propertySummaries ?? []).map((property: any) => ({
        propertyId: property.property?.split('/')[1] || '',
        propertyName: property.displayName || 'Unnamed Property',
        accountId: account.account?.split('/')[1] || '',
        accountName: account.displayName || 'Unnamed Account',
      }))
    )

    console.log('Found properties:', properties.length)
    return NextResponse.json({ properties })
  } catch (error) {
    console.error('Error fetching GA4 properties:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
