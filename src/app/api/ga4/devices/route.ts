import { NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'
import { transformToDeviceData } from '@/lib/utils/ga4-transformer'
import { connectToDatabase } from '@/lib/mongodb/client'
import AnalyticsData from '@/lib/mongodb/models/analytics-data'

const DATA_URL = (propertyId: string) => `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`
const CACHE_DURATION_MS = 1 * 60 * 1000 // 1 minute for testing

export async function GET(request: Request) {
  console.log('📱 [devices] Starting request')
  
  let sess = await parseSession()
  if (!sess) {
    console.error('❌ [devices] No session found')
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  }
  
  console.log('✅ [devices] Session found:', { userId: sess.userId, hasProperty: !!sess.propertyId })
  
  sess = await ensureAccessToken(sess) ?? sess
  if (!sess) {
    console.error('❌ [devices] Token refresh failed')
    return NextResponse.json({ error: 'TOKEN_REFRESH_FAILED' }, { status: 401 })
  }
  
  if (!sess.propertyId) {
    console.error('❌ [devices] No property selected')
    return NextResponse.json({ error: 'NO_PROPERTY_SELECTED' }, { status: 400 })
  }

  // Extract dateRange and conversionEvent from URL parameters
  const { searchParams } = new URL(request.url)
  const dateRange = searchParams.get('dateRange') || '30 days'
  const conversionEvent = searchParams.get('conversionEvent') || 'conversions'
  
  console.log('📱 [devices] Request params:', { propertyId: sess.propertyId, dateRange, conversionEvent })

  // Check for cached data
  try {
    await connectToDatabase()
    const cached = await AnalyticsData.findOne({
      userId: sess.userId,
      propertyId: sess.propertyId,
      dateRange,
      dataType: 'devices',
      conversionEvent,
      fetchedAt: { $gte: new Date(Date.now() - CACHE_DURATION_MS) }
    }).sort({ fetchedAt: -1 })

    if (cached) {
      console.log('✅ [devices] Returning cached data')
      return NextResponse.json({ 
        success: true,
        data: cached.data,
        cached: true
      })
    } else {
      console.log('📱 [devices] No cache found, fetching from GA4')
    }
  } catch (cacheError) {
    console.warn('⚠️ [devices] Cache check failed:', cacheError)
  }

  // Map date range to GA4 format
  const dateRangeMap: Record<string, string> = {
    '7 days': '7daysAgo',
    '14 days': '14daysAgo',
    '30 days': '30daysAgo',
    '90 days': '90daysAgo',
  }
  const startDate = dateRangeMap[dateRange] || '30daysAgo'

  const body = {
    dateRanges: [{ startDate, endDate: 'today' }],
    dimensions: [
      { name: 'deviceCategory' },
      { name: 'operatingSystem' },
      { name: 'browser' }
    ],
    dimensionFilter: {
      filter: {
        fieldName: 'pageReferrer',
        stringFilter: {
          matchType: 'PARTIAL_REGEXP',
          value: '(chatgpt|claude|gemini|perplexity|copilot|bard|openai|anthropic|xai|grok|poe|character\\.ai)',
          caseSensitive: false
        }
      }
    },
    metrics: [
      { name: 'sessions' },
      { name: conversionEvent === 'conversions' ? 'conversions' : `keyEvents:${conversionEvent}` },
      { name: 'bounceRate' },
      { name: 'averageSessionDuration' },
      { name: 'engagementRate' },
      { name: 'newUsers' },
      { name: 'totalUsers' }
    ],
    keepEmptyRows: false,
    limit: 10000
  }

  console.log('🔍 [devices] Calling GA4 API:', DATA_URL(sess.propertyId))
  console.log('🔍 [devices] Access token (first 20 chars):', sess.accessToken?.substring(0, 20))
  
  const res = await fetch(DATA_URL(sess.propertyId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sess.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  })

  console.log('🔍 [devices] GA4 API response status:', res.status)
  
  if (!res.ok) {
    const err = await res.text()
    console.error('❌ [devices] GA4 API failed:', { 
      status: res.status, 
      statusText: res.statusText,
      error: err 
    })
    return NextResponse.json({ error: 'GA4_API_FAILED', details: err }, { status: res.status })
  }

  const json = await res.json()
  console.log('✅ [devices] GA4 API success:', { rowCount: json.rows?.length || 0 })
  
  // Transform the raw GA4 data to frontend format
  const transformed = transformToDeviceData(json)
  console.log('✅ [devices] Transformed data:', { 
    deviceCategories: transformed.deviceBreakdown?.length || 0,
    osCount: transformed.osBreakdown?.length || 0,
    browserCount: transformed.browserBreakdown?.length || 0
  })
  
  // Save to MongoDB cache
  try {
    await AnalyticsData.create({
      userId: sess.userId,
      propertyId: sess.propertyId,
      dateRange,
      dataType: 'devices',
      conversionEvent,
      data: transformed,
      fetchedAt: new Date()
    })
    console.log('✅ [devices] Cached to MongoDB')
  } catch (saveError) {
    console.warn('⚠️ [devices] Cache save failed:', saveError)
  }
  
  return NextResponse.json({ 
    success: true,
    data: transformed,
    cached: false
  })
}
