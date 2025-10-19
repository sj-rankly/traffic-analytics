import { NextRequest, NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'
import { connectToDatabase } from '@/lib/mongodb/client'
import AnalyticsData from '@/lib/mongodb/models/analytics-data'
import { transformToPagesData } from '@/lib/utils/ga4-transformer'

export async function GET(request: NextRequest) {
  try {
    console.log('📄 [pages] Starting request')
    
    // Parse session
    let sess = await parseSession()
    if (!sess) {
      console.error('❌ [pages] No session found')
      return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
    }
    
    console.log('✅ [pages] Session found:', { userId: sess.userId, hasProperty: !!sess.propertyId })
    
    sess = await ensureAccessToken(sess) ?? sess
    if (!sess) {
      console.error('❌ [pages] Token refresh failed')
      return NextResponse.json({ error: 'TOKEN_REFRESH_FAILED' }, { status: 401 })
    }
    
    if (!sess.propertyId) {
      console.error('❌ [pages] No property selected')
      return NextResponse.json({ error: 'NO_PROPERTY_SELECTED' }, { status: 400 })
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const dateRange = searchParams.get('dateRange') || '30 days'
    const conversionEvent = searchParams.get('conversionEvent') || 'conversions'
    
    console.log('📄 [pages] Request params:', { 
      propertyId: sess.propertyId, 
      dateRange,
      conversionEvent
    })

    // Check for cached data first
    try {
      await connectToDatabase()
      const cached = await AnalyticsData.findOne({
        userId: sess.userId,
        propertyId: sess.propertyId,
        dateRange,
        dataType: 'pages',
        conversionEvent,
        fetchedAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) } // 5 minutes cache
      })

      if (cached) {
        console.log('✅ [pages] Returning cached data')
        return NextResponse.json({ 
          success: true, 
          data: cached.data,
          cached: true 
        })
      }
    } catch (cacheError) {
      console.warn('⚠️ [pages] Cache check failed:', cacheError)
    }

    console.log('📄 [pages] No cache found, fetching from GA4')

    // Map date ranges to GA4 format
    const dateRangeMap: { [key: string]: string } = {
      '7 days': '7daysAgo',
      '14 days': '14daysAgo', 
      '30 days': '30daysAgo'
    }

    const ga4DateRange = dateRangeMap[dateRange] || '30daysAgo'

    // Prepare GA4 API request
    const requestBody = {
      dateRanges: [
        {
          startDate: ga4DateRange,
          endDate: 'yesterday' // Use yesterday to avoid incomplete data
        }
      ],
      dimensions: [
        { name: 'pagePath' },
        { name: 'pageTitle' },
        { name: 'sessionSource' },
        { name: 'sessionMedium' }
      ],
      dimensionFilter: {
        filter: {
          fieldName: 'sessionSource',
          stringFilter: {
            matchType: 'PARTIAL_REGEXP',
            value: '(chatgpt|claude|gemini|perplexity|copilot|bard|openai|anthropic|xai|grok|poe|character\\.ai)',
            caseSensitive: false
          }
        }
      },
      metrics: [
        { name: 'sessions' },
        { name: 'engagementRate' },
        { name: conversionEvent }, // Use the selected conversion event
        { name: 'bounceRate' },
        { name: 'averageSessionDuration' },
        { name: 'screenPageViewsPerSession' },
        { name: 'newUsers' },
        { name: 'totalUsers' }
      ],
      keepEmptyRows: false,
      limit: 10000
    }

    console.log('🔍 [pages] Calling GA4 API:', `https://analyticsdata.googleapis.com/v1beta/properties/${sess.propertyId}:runReport`)
    console.log('🔍 [pages] Request body:', JSON.stringify(requestBody, null, 2))
    console.log('🔍 [pages] Access token (first 20 chars):', sess.accessToken?.substring(0, 20))
    console.log('🎯 [pages] Using conversion event:', conversionEvent)

    // Call GA4 API
    const ga4Response = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${sess.propertyId}:runReport`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sess.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      }
    )
    console.log('🔍 [pages] GA4 API response status:', ga4Response.status)

    if (!ga4Response.ok) {
      const errorText = await ga4Response.text()
      console.error('❌ [pages] GA4 API error:', errorText)
      return NextResponse.json({ error: 'GA4 API error' }, { status: ga4Response.status })
    }

    const ga4Data = await ga4Response.json()
    console.log('✅ [pages] GA4 API success:', { rowCount: ga4Data.rows?.length || 0 })
    console.log('📄 [pages] Sample GA4 rows:', ga4Data.rows?.slice(0, 3).map((row: any) => ({
      pagePath: row.dimensionValues?.[0]?.value,
      pageTitle: row.dimensionValues?.[1]?.value,
      sessionSource: row.dimensionValues?.[2]?.value,
      sessionMedium: row.dimensionValues?.[3]?.value,
      sessions: row.metricValues?.[0]?.value
    })))

    // Transform the data
    const transformedData = transformToPagesData(ga4Data, conversionEvent)
    console.log('✅ [pages] Transformed data:', { 
      pageCount: transformedData.pages?.length || 0,
      totalSessions: transformedData.summary?.totalSessions || 0
    })

    // Cache the result
    try {
      await AnalyticsData.findOneAndUpdate(
        { 
          userId: sess.userId,
          propertyId: sess.propertyId,
          dateRange,
          dataType: 'pages',
          conversionEvent
        },
        { 
          data: transformedData,
          fetchedAt: new Date()
        },
        { upsert: true }
      )
    } catch (cacheError) {
      console.warn('⚠️ [pages] Cache save failed:', cacheError)
    }

    console.log('✅ [pages] Cached to MongoDB')

    return NextResponse.json({ 
      success: true, 
      data: transformedData 
    })

  } catch (error) {
    console.error('❌ [pages] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
