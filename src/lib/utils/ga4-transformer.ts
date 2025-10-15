/**
 * GA4 Data Transformation Utilities
 * Transforms raw GA4 API responses into frontend-ready formats
 */

interface GA4Row {
  dimensionValues?: Array<{ value: string }>
  metricValues?: Array<{ value: string }>
}

interface GA4Response {
  rows?: GA4Row[]
  rowCount?: number
}

interface PlatformSplitItem {
  name: string
  value: number
  color: string
}

interface RankingItem {
  rank: number
  name: string
  sessions: number
  percentage: string
}

interface TransformedData {
  platformSplit: PlatformSplitItem[]
  rankings: RankingItem[]
  totalSessions: number
  summary: {
    totalSessions: number
    topPlatform: string
    topPlatformShare: number
  }
}

// Platform color mapping
const PLATFORM_COLORS: Record<string, string> = {
  'chatgpt': '#10a37f',
  'claude': '#c96dd8', 
  'gemini': '#4285f4',
  'perplexity': '#1fb0e8',
  'organic': '#34a853',
  'direct': '#ea4335',
  'referral': '#fbbc04',
  'social': '#ff6d01',
  'email': '#46bdc6',
  'paid': '#9334e6',
  'other': '#6b7280'
}

// LLM Platform detection from source/medium
const LLM_PATTERNS: Record<string, RegExp> = {
  'chatgpt': /chatgpt|openai/i,
  'claude': /claude|anthropic/i,
  'gemini': /gemini|bard|google.*ai/i,
  'perplexity': /perplexity/i,
}

/**
 * Detect platform type from GA4 source and medium
 */
function detectPlatform(source: string, medium: string): string {
  const combined = `${source} ${medium}`.toLowerCase()
  
  // Check LLM platforms first
  for (const [platform, pattern] of Object.entries(LLM_PATTERNS)) {
    if (pattern.test(combined)) {
      return platform
    }
  }
  
  // Check standard traffic sources
  if (medium === 'organic') return 'organic'
  if (medium === '(none)' || source === '(direct)') return 'direct'
  if (medium === 'referral') return 'referral'
  if (medium === 'social' || medium === 'social-network') return 'social'
  if (medium === 'email') return 'email'
  if (medium === 'cpc' || medium === 'ppc') return 'paid'
  
  return 'other'
}

/**
 * Get color for a platform
 */
function getPlatformColor(platform: string): string {
  return PLATFORM_COLORS[platform.toLowerCase()] || PLATFORM_COLORS.other
}

/**
 * Transform GA4 raw data to platform split format
 */
export function transformToPlatformSplit(ga4Response: GA4Response): TransformedData {
  const rows = ga4Response.rows || []
  
  // Aggregate sessions by detected platform
  const platformMap = new Map<string, number>()
  
  for (const row of rows) {
    const source = row.dimensionValues?.[0]?.value || ''
    const medium = row.dimensionValues?.[1]?.value || ''
    const sessions = parseInt(row.metricValues?.[0]?.value || '0')
    
    const platform = detectPlatform(source, medium)
    const current = platformMap.get(platform) || 0
    platformMap.set(platform, current + sessions)
  }
  
  // Calculate total sessions
  const totalSessions = Array.from(platformMap.values()).reduce((sum, val) => sum + val, 0)
  
  // Convert to array and sort by sessions (descending)
  const platformData = Array.from(platformMap.entries())
    .map(([name, sessions]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      sessions,
      percentage: totalSessions > 0 ? (sessions / totalSessions * 100) : 0
    }))
    .sort((a, b) => b.sessions - a.sessions)
  
  // Create platform split (for pie chart)
  const platformSplit: PlatformSplitItem[] = platformData.map(item => ({
    name: item.name,
    value: item.percentage,
    color: getPlatformColor(item.name)
  }))
  
  // Create rankings (for table)
  const rankings: RankingItem[] = platformData.map((item, index) => ({
    rank: index + 1,
    name: item.name,
    sessions: item.sessions,
    percentage: `${item.percentage.toFixed(1)}%`
  }))
  
  // Top platform info
  const topPlatform = platformData[0]?.name || 'N/A'
  const topPlatformShare = platformData[0]?.percentage || 0
  
  return {
    platformSplit,
    rankings,
    totalSessions,
    summary: {
      totalSessions,
      topPlatform,
      topPlatformShare
    }
  }
}

/**
 * Transform GA4 raw data to LLM platforms format
 */
export function transformToLLMPlatforms(ga4Response: GA4Response): {
  platforms: Array<{
    name: string
    sessions: number
    engagementRate: number
    conversions: number
  }>
  summary: {
    totalLLMSessions: number
    totalLLMConversions: number
    avgEngagementRate: number
  }
} {
  const rows = ga4Response.rows || []
  
  // Filter and aggregate only LLM platforms
  const llmMap = new Map<string, { sessions: number; engagementRate: number; conversions: number; count: number }>()
  
  for (const row of rows) {
    const source = row.dimensionValues?.[0]?.value || ''
    const medium = row.dimensionValues?.[1]?.value || ''
    const sessions = parseInt(row.metricValues?.[0]?.value || '0')
    const engagementRate = parseFloat(row.metricValues?.[1]?.value || '0')
    const conversions = parseInt(row.metricValues?.[2]?.value || '0')
    
    const platform = detectPlatform(source, medium)
    
    // Only include LLM platforms
    if (Object.keys(LLM_PATTERNS).includes(platform)) {
      const current = llmMap.get(platform) || { sessions: 0, engagementRate: 0, conversions: 0, count: 0 }
      llmMap.set(platform, {
        sessions: current.sessions + sessions,
        engagementRate: current.engagementRate + engagementRate,
        conversions: current.conversions + conversions,
        count: current.count + 1
      })
    }
  }
  
  // Convert to array
  const platforms = Array.from(llmMap.entries()).map(([name, data]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    sessions: data.sessions,
    engagementRate: data.count > 0 ? data.engagementRate / data.count : 0,
    conversions: data.conversions
  }))
  
  // Calculate summary
  const totalLLMSessions = platforms.reduce((sum, p) => sum + p.sessions, 0)
  const totalLLMConversions = platforms.reduce((sum, p) => sum + p.conversions, 0)
  const avgEngagementRate = platforms.length > 0 
    ? platforms.reduce((sum, p) => sum + p.engagementRate, 0) / platforms.length 
    : 0
  
  return {
    platforms,
    summary: {
      totalLLMSessions,
      totalLLMConversions,
      avgEngagementRate
    }
  }
}

