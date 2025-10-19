import { NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'

const DATA_URL = (propertyId: string) => `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`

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

  // Map date range to GA4 format - use yesterday as end date to avoid today's incomplete data
  const dateRangeMap: Record<string, string> = {
    '7 days': '7daysAgo', // Use 7daysAgo for exactly 7 days
    '14 days': '14daysAgo', // Use 14daysAgo for exactly 14 days
    '30 days': '30daysAgo', // Use 30daysAgo for exactly 30 days  
  }
  const startDate = dateRangeMap[dateRange] || '30daysAgo'

  const body = {
    dateRanges: [{ startDate, endDate: 'yesterday' }], // Use yesterday to avoid incomplete today data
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
    
    // Detect platform using the same logic as platform-split
    const platform = detectPlatform(source, medium)
    
    if (!dateMap.has(date)) {
      dateMap.set(date, new Map())
    }
    
    const platformMap = dateMap.get(date)!
    const current = platformMap.get(platform) || 0
    platformMap.set(platform, current + sessions)
  }
  
  // Debug: Log unique dates
  const uniqueDates = Array.from(dateMap.keys()).sort()
  console.log('📅 [platform-trends] Unique dates from GA4:', uniqueDates)
  console.log('📅 [platform-trends] Total unique dates:', uniqueDates.length)
  
  // Define all 8 expected platforms
  const allPlatforms = ['organic', 'direct', 'referral', 'LLMs', 'other', 'social', 'email', 'paid']
  
  // Convert to array format with LLM aggregation
  const result = Array.from(dateMap.entries())
    .map(([date, platformMap]) => {
      const dataPoint: any = { date: formatDate(date) }
      
      // Aggregate LLM platforms into single "LLMs" entry
      const llmPlatforms = ['chatgpt', 'claude', 'gemini', 'perplexity']
      let llmSessions = 0
      
      // Collect LLM sessions
      llmPlatforms.forEach(llmPlatform => {
        const sessions = platformMap.get(llmPlatform) || 0
        llmSessions += sessions
        platformMap.delete(llmPlatform) // Remove individual LLM platforms
      })
      
      // Add aggregated LLMs (always include, even if 0)
      dataPoint['LLMs'] = llmSessions
      
      // Add all platforms with their actual sessions or 0
      allPlatforms.forEach(platform => {
        if (platform === 'LLMs') {
          // Already added above
          return
        }
        dataPoint[platform] = platformMap.get(platform) || 0
      })
      
      return dataPoint
    })
    .sort((a, b) => a.date.localeCompare(b.date))
  
  // Limit to exact number of days requested - take the most recent days
  const expectedDays = dateRange === '7 days' ? 7 : dateRange === '14 days' ? 14 : dateRange === '30 days' ? 30 : 30
  
  // If we have more days than expected, take only the last N days
  let limitedResult = result
  if (result.length > expectedDays) {
    limitedResult = result.slice(-expectedDays)
    console.log('🔧 [platform-trends] Filtered from', result.length, 'to', limitedResult.length, 'days')
  }
  
  console.log('📈 [platform-trends] Trend data points:', limitedResult.length)
  console.log('📅 [platform-trends] Final result dates:', limitedResult.map(r => r.date))
  console.log('📅 [platform-trends] Expected days:', expectedDays, 'Actual days:', limitedResult.length)
  
  return limitedResult
}

function detectPlatform(source: string, medium: string): string {
  const combined = `${source} ${medium}`.toLowerCase()
  
  // Check LLM platforms first
  if (/chatgpt|openai/i.test(combined)) return 'chatgpt'
  if (/claude|anthropic/i.test(combined)) return 'claude'
  if (/gemini|bard|google.*ai/i.test(combined)) return 'gemini'
  if (/perplexity/i.test(combined)) return 'perplexity'
  
  // Check standard traffic sources
  if (medium === 'organic') return 'organic'
  if (medium === '(none)' || source === '(direct)') return 'direct'
  if (medium === 'referral') return 'referral'
  if (medium === 'social' || medium === 'social-network') return 'social'
  if (medium === 'email') return 'email'
  if (medium === 'cpc' || medium === 'ppc') return 'paid'
  
  return 'other'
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