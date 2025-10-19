import { NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'
import { transformToLLMPlatforms } from '@/lib/utils/ga4-transformer'
import { connectToDatabase } from '@/lib/mongodb/client'
import AnalyticsData from '@/lib/mongodb/models/analytics-data'

const DATA_URL = (propertyId: string) => `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`
const CACHE_DURATION_MS = 1 * 60 * 1000 // 1 minute for testing

export async function GET(request: Request) {
  console.log('🤖 [llm-platforms] Starting request')
  
  let sess = await parseSession()
  if (!sess) {
    console.error('❌ [llm-platforms] No session found')
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  }
  
  console.log('✅ [llm-platforms] Session found:', { userId: sess.userId, hasProperty: !!sess.propertyId })
  
  sess = await ensureAccessToken(sess) ?? sess
  if (!sess) {
    console.error('❌ [llm-platforms] Token refresh failed')
    return NextResponse.json({ error: 'TOKEN_REFRESH_FAILED' }, { status: 401 })
  }
  
  if (!sess.propertyId) {
    console.error('❌ [llm-platforms] No property selected')
    return NextResponse.json({ error: 'NO_PROPERTY_SELECTED' }, { status: 400 })
  }

  // Extract dateRange from URL parameters
  const { searchParams } = new URL(request.url)
  const dateRange = searchParams.get('dateRange') || '30 days'
  
  console.log('🤖 [llm-platforms] Request params:', { propertyId: sess.propertyId, dateRange })

  // Check for cached data
  try {
    await connectToDatabase()
    const cached = await AnalyticsData.findOne({
      userId: sess.userId,
      propertyId: sess.propertyId,
      dateRange,
      dataType: 'llm_platforms',
      fetchedAt: { $gte: new Date(Date.now() - CACHE_DURATION_MS) }
    }).sort({ fetchedAt: -1 })

    if (cached) {
      console.log('✅ [llm-platforms] Returning cached data')
      return NextResponse.json({ 
        success: true,
        data: cached.data,
        cached: true
      })
    } else {
      console.log('🤖 [llm-platforms] No cache found, fetching from GA4')
    }
  } catch (cacheError) {
    console.warn('⚠️ [llm-platforms] Cache check failed:', cacheError)
  }

  // Map date range to GA4 format
  const dateRangeMap: Record<string, string> = {
    '7 days': '7daysAgo',
    '14 days': '14daysAgo',
    '30 days': '30daysAgo',
  }
  const startDate = dateRangeMap[dateRange] || '30daysAgo'

  const body = {
    dateRanges: [{ startDate, endDate: 'today' }],
    dimensions: [{ name: 'pageReferrer' }],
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
      { name: 'engagementRate' },
      { name: 'conversions' },
      { name: 'bounceRate' },
      { name: 'averageSessionDuration' },
      { name: 'screenPageViewsPerSession' },
      { name: 'newUsers' },
      { name: 'totalUsers' }
    ],
    keepEmptyRows: false,
    limit: 10000,
  }

  console.log('🔍 [llm-platforms] Calling GA4 API:', DATA_URL(sess.propertyId))
  
  const res = await fetch(DATA_URL(sess.propertyId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sess.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  })

  if (!res.ok) {
    const err = await res.text()
    console.error('❌ [llm-platforms] GA4 API failed:', { status: res.status, error: err })
    return NextResponse.json({ error: 'DATA_API_FAILED', detail: err }, { status: 500 })
  }

  const json = await res.json()
  console.log('✅ [llm-platforms] GA4 API success:', { rowCount: json.rows?.length || 0 })
  
  // Transform the raw GA4 data to LLM platforms format
  const transformed = transformToLLMPlatforms(json)
  console.log('✅ [llm-platforms] Transformed data:', { 
    platformCount: transformed.platforms?.length || 0,
    totalSessions: transformed.summary?.totalLLMSessions || 0
  })
  
  // Save to MongoDB cache
  try {
    await AnalyticsData.create({
      userId: sess.userId,
      propertyId: sess.propertyId,
      dateRange,
      dataType: 'llm_platforms',
      data: transformed,
      fetchedAt: new Date()
    })
    console.log('✅ [llm-platforms] Cached to MongoDB')
  } catch (saveError) {
    console.warn('⚠️ [llm-platforms] Cache save failed:', saveError)
  }
  
  return NextResponse.json({ 
    success: true,
    data: transformed,
    cached: false
  })
}