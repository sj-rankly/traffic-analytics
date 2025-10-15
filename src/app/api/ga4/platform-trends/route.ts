import { NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'

const DATA_URL = (propertyId: string) => `https://analyticsdata.googleapis.com/v1beta/${propertyId}:runReport`

export async function GET(request: Request) {
  console.log('📈 [platform-trends] Starting request')
  
  let sess = await parseSession()
  if (!sess) {
    console.error('❌ [platform-trends] No session found')
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  }
  
  console.log('✅ [platform-trends] Session found:', { userId: sess.userId, hasProperty: !!sess.propertyId })
  
  sess = await ensureAccessToken(sess) ?? sess
  if (!sess) {
    console.error('❌ [platform-trends] Token refresh failed')
    return NextResponse.json({ error: 'TOKEN_REFRESH_FAILED' }, { status: 401 })
  }
  
  if (!sess.propertyId) {
    console.error('❌ [platform-trends] No property selected')
    return NextResponse.json({ error: 'NO_PROPERTY_SELECTED' }, { status: 400 })
  }

  // Extract dateRange from URL parameters
  const { searchParams } = new URL(request.url)
  const dateRange = searchParams.get('dateRange') || '30 days'
  
  console.log('📊 [platform-trends] Fetching data:', { propertyId: sess.propertyId, dateRange })

  // Map date range to GA4 format
  const dateRangeMap: Record<string, string> = {
    '7 days': '7daysAgo',
    '30 days': '30daysAgo',
    '90 days': '90daysAgo',
  }
  const startDate = dateRangeMap[dateRange] || '30daysAgo'

  const body = {
    dateRanges: [{ startDate, endDate: 'today' }],
    dimensions: [{ name: 'date' }, { name: 'sessionSource' }, { name: 'sessionMedium' }],
    metrics: [{ name: 'sessions' }],
    keepEmptyRows: false,
    limit: 10000,
  }

  console.log('🔍 [platform-trends] Calling GA4 API:', DATA_URL(sess.propertyId))
  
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
    console.error('❌ [platform-trends] GA4 API failed:', { status: res.status, error: err })
    return NextResponse.json({ error: 'DATA_API_FAILED', detail: err }, { status: 500 })
  }

  const json = await res.json()
  console.log('✅ [platform-trends] GA4 API success:', { rowCount: json.rows?.length || 0 })
  
  // Transform data to trend format
  const trendData = transformToTrendData(json, dateRange)
  console.log('✅ [platform-trends] Transformed data:', { dataPoints: trendData.length })
  
  return NextResponse.json({ 
    success: true,
    data: trendData
  })
}

// Transform GA4 rows to trend chart data
function transformToTrendData(ga4Response: any, dateRange: string) {
  const rows = ga4Response.rows || []
  
  // Group by date and platform
  const dateMap = new Map<string, Map<string, number>>()
  
  for (const row of rows) {
    const date = row.dimensionValues?.[0]?.value || ''
    const source = row.dimensionValues?.[1]?.value || ''
    const medium = row.dimensionValues?.[2]?.value || ''
    const sessions = parseInt(row.metricValues?.[0]?.value || '0')
    
    // Detect platform
    const platform = detectPlatform(source, medium)
    
    if (!dateMap.has(date)) {
      dateMap.set(date, new Map())
    }
    
    const platformMap = dateMap.get(date)!
    const current = platformMap.get(platform) || 0
    platformMap.set(platform, current + sessions)
  }
  
  // Convert to array format
  const result = Array.from(dateMap.entries())
    .map(([date, platformMap]) => {
      const dataPoint: any = { date: formatDate(date) }
      platformMap.forEach((sessions, platform) => {
        dataPoint[platform] = sessions
      })
      return dataPoint
    })
    .sort((a, b) => a.date.localeCompare(b.date))
  
  console.log('📈 [platform-trends] Trend data points:', result.length)
  return result
}

function detectPlatform(source: string, medium: string): string {
  const combined = `${source} ${medium}`.toLowerCase()
  
  if (/chatgpt|openai/i.test(combined)) return 'ChatGPT'
  if (/claude|anthropic/i.test(combined)) return 'Claude'
  if (/gemini|bard|google.*ai/i.test(combined)) return 'Gemini'
  if (/perplexity/i.test(combined)) return 'Perplexity'
  if (medium === 'organic') return 'Organic Search'
  if (medium === '(none)' || source === '(direct)') return 'Direct'
  if (medium === 'referral') return 'Referral'
  if (medium === 'social') return 'Social'
  if (medium === 'cpc' || medium === 'ppc') return 'Paid Search'
  
  return 'Other'
}

function formatDate(dateStr: string): string {
  // GA4 returns YYYYMMDD format, convert to readable format
  if (dateStr.length === 8) {
    const year = dateStr.substring(0, 4)
    const month = dateStr.substring(4, 6)
    const day = dateStr.substring(6, 8)
    return `${month}/${day}`
  }
  return dateStr
}