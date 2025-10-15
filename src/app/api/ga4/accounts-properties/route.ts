import { NextRequest, NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'

export async function GET(request: NextRequest) {
  try {
    // Use unified session management
    let sess = await parseSession()
    if (!sess) {
      return NextResponse.json({ error: 'No session' }, { status: 401 })
    }

    // Ensure access token is valid (refresh if needed)
    sess = await ensureAccessToken(sess) ?? sess
    if (!sess || !sess.accessToken) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 })
    }

    // Fetch accounts and properties from Google Analytics Admin API
    const accountsResponse = await fetch(
      'https://analyticsadmin.googleapis.com/v1beta/accountSummaries',
      {
        headers: {
          'Authorization': `Bearer ${sess.accessToken}`,
        },
      }
    )

    if (!accountsResponse.ok) {
      console.error('Failed to fetch accounts:', await accountsResponse.text())
      return NextResponse.json({ error: 'Failed to fetch GA4 accounts' }, { status: 500 })
    }

    const accountsData = await accountsResponse.json()
    
    // Format the response
    const accounts = (accountsData.accountSummaries || []).map((account: any) => ({
      accountId: account.account?.split('/')[1],
      accountName: account.displayName,
      properties: (account.propertySummaries || []).map((property: any) => ({
        propertyId: property.property?.split('/')[1],
        propertyName: property.displayName,
      })),
    }))

    return NextResponse.json({
      success: true,
      data: {
        accounts,
      },
    })
  } catch (error) {
    console.error('Error in accounts-properties API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

