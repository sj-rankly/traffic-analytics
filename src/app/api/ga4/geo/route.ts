import { NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'
import { transformToGeoData } from '@/lib/utils/ga4-transformer'
import { connectToDatabase } from '@/lib/mongodb/client'
import AnalyticsData from '@/lib/mongodb/models/analytics-data'

const DATA_URL = (propertyId: string) => `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`
const CACHE_DURATION_MS = 1 * 60 * 1000 // 1 minute for testing

export async function GET(request: Request) {
  console.log('🌍 [geo] Starting request')
  
  let sess = await parseSession()
  if (!sess) {
    console.error('❌ [geo] No session found')
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  }
  
  console.log('✅ [geo] Session found:', { userId: sess.userId, hasProperty: !!sess.propertyId })
  
  sess = await ensureAccessToken(sess) ?? sess
  if (!sess) {
    console.error('❌ [geo] Token refresh failed')
    return NextResponse.json({ error: 'TOKEN_REFRESH_FAILED' }, { status: 401 })
  }
  
  if (!sess.propertyId) {
    console.error('❌ [geo] No property selected')
    return NextResponse.json({ error: 'NO_PROPERTY_SELECTED' }, { status: 400 })
  }

  // Extract dateRange from URL parameters
  const { searchParams } = new URL(request.url)
  const dateRange = searchParams.get('dateRange') || '30 days'
  
  console.log('🌍 [geo] Request params:', { propertyId: sess.propertyId, dateRange })

  // Check for cached data
  try {
    await connectToDatabase()
    const cached = await AnalyticsData.findOne({
      userId: sess.userId,
      propertyId: sess.propertyId,
      dateRange,
      dataType: 'geo',
      fetchedAt: { $gte: new Date(Date.now() - CACHE_DURATION_MS) }
    }).sort({ fetchedAt: -1 })

    if (cached) {
      console.log('✅ [geo] Returning cached data')
      return NextResponse.json({ 
        success: true,
        data: cached.data,
        cached: true
      })
    } else {
      console.log('🌍 [geo] No cache found, fetching from GA4')
    }
  } catch (cacheError) {
    console.warn('⚠️ [geo] Cache check failed:', cacheError)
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
    dimensions: [{ name: 'country' }],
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
      { name: 'conversions' },
      { name: 'bounceRate' },
      { name: 'averageSessionDuration' },
      { name: 'engagementRate' },
      { name: 'newUsers' },
      { name: 'totalUsers' }
    ],
    keepEmptyRows: false,
    limit: 100,
    orderBys: [{ metric: { metricName: 'sessions' }, desc: true }]
  }

  console.log('🔍 [geo] Calling GA4 API:', DATA_URL(sess.propertyId))
  console.log('🔍 [geo] Access token (first 20 chars):', sess.accessToken?.substring(0, 20))
  
  const res = await fetch(DATA_URL(sess.propertyId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sess.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  })

  console.log('🔍 [geo] GA4 API response status:', res.status)
  
  if (!res.ok) {
    const err = await res.text()
    console.error('❌ [geo] GA4 API failed:', { 
      status: res.status, 
      statusText: res.statusText,
      error: err 
    })
    return NextResponse.json({ error: 'GA4_API_FAILED', details: err }, { status: res.status })
  }

  const json = await res.json()
  console.log('✅ [geo] GA4 API success:', { rowCount: json.rows?.length || 0 })
  
  // Also fetch platform breakdown (pageReferrer dimension)
  const platformBody = {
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
    metrics: [{ name: 'sessions' }],
    keepEmptyRows: false,
    limit: 10
  }

  const platformRes = await fetch(DATA_URL(sess.propertyId), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sess.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(platformBody),
    cache: 'no-store',
  })

  let platformBreakdown: any[] = []
  if (platformRes.ok) {
    const platformJson = await platformRes.json()
    
    // Aggregate sessions by platform
    const platformMap = new Map<string, { name: string; favicon: string; sessions: number }>()
    
    for (const row of platformJson.rows || []) {
      const pageReferrer = row.dimensionValues?.[0]?.value || ''
      const sessions = parseFloat(row.metricValues?.[0]?.value || '0')
      
      // Detect platform
      let platform = 'other'
      let favicon = ''
      
      if (pageReferrer.includes('chatgpt') || pageReferrer.includes('openai')) {
        platform = 'ChatGPT'
        favicon = 'https://www.google.com/s2/favicons?domain=chatgpt.com&sz=32'
      } else if (pageReferrer.includes('claude') || pageReferrer.includes('anthropic')) {
        platform = 'Claude'
        favicon = 'https://claude.ai/images/claude-app-icon.png'
      } else if (pageReferrer.includes('gemini') || pageReferrer.includes('bard')) {
        platform = 'Gemini'
        favicon = 'https://www.gstatic.com/lamda/images/gemini_favicon_f069958c85030456e93de685481c559f160ea06b.png'
      } else if (pageReferrer.includes('perplexity')) {
        platform = 'Perplexity'
        favicon = 'https://www.google.com/s2/favicons?domain=perplexity.ai&sz=32'
      } else if (pageReferrer.includes('copilot')) {
        platform = 'Copilot'
        favicon = 'https://www.bing.com/sa/simg/favicon-trans-bg-blue-mg.ico'
      }
      
      if (platform !== 'other' && sessions > 0) {
        const existing = platformMap.get(platform)
        if (existing) {
          existing.sessions += Math.round(sessions)
        } else {
          platformMap.set(platform, {
            name: platform,
            favicon,
            sessions: Math.round(sessions)
          })
        }
      }
    }
    
    platformBreakdown = Array.from(platformMap.values()).sort((a, b) => b.sessions - a.sessions)
    
    console.log('🤖 [geo] Platform breakdown:', platformBreakdown)
  }
  
  // Transform the raw GA4 data to frontend format
  const transformed = transformToGeoData(json)
  console.log('✅ [geo] Transformed data:', { 
    countryCount: transformed.countries?.length || 0,
    totalSessions: transformed.totalSessions
  })
  
  // Add platform breakdown to the response
  const finalData = {
    ...transformed,
    platformBreakdown
  }
  
  // Save to MongoDB cache
  try {
    await AnalyticsData.create({
      userId: sess.userId,
      propertyId: sess.propertyId,
      dateRange,
      dataType: 'geo',
      data: finalData,
      fetchedAt: new Date()
    })
    console.log('✅ [geo] Cached to MongoDB')
  } catch (saveError) {
    console.warn('⚠️ [geo] Cache save failed:', saveError)
  }
  
  return NextResponse.json({ 
    success: true,
    data: finalData,
    cached: false
  })
}
