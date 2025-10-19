/**
 * GA4 Data Processing Utilities
 * Modular functions for processing Google Analytics 4 data
 */

import { LLM_DETECTION_KEYWORDS } from '@/lib/constants/llm-traffic'

export interface RawGA4Row {
  dimensionValues?: Array<{ value?: string }>
  metricValues?: Array<{ value?: string }>
}

export interface ProcessedMetrics {
  sessions: number
  pageViews: number
  bounceRate: number
  sessionDuration: number
  count: number
}

export interface AggregatedData {
  [key: string]: ProcessedMetrics
}

/**
 * Detect LLM provider from session source and medium (consistent approach)
 */
export function detectLLMProvider(
  sessionSource: string,
  sessionMedium: string,
  llmKeywords: string[]
): string | null {
  const combined = `${sessionSource} ${sessionMedium}`.toLowerCase()

  // Use consistent platform detection patterns
  if (/chatgpt|openai/i.test(combined)) return 'chatgpt'
  if (/claude|anthropic/i.test(combined)) return 'claude'
  if (/gemini|bard|google.*ai/i.test(combined)) return 'gemini'
  if (/perplexity/i.test(combined)) return 'perplexity'
  if (/copilot|bing.*chat/i.test(combined)) return 'copilot'
  if (/xai|grok/i.test(combined)) return 'xai'
  if (/poe|quora/i.test(combined)) return 'poe'
  if (/character\.ai/i.test(combined)) return 'character-ai'
  if (/deepseek/i.test(combined)) return 'deepseek'

  // Fallback to keyword matching for other platforms
  for (const keyword of llmKeywords) {
    if (combined.includes(keyword.toLowerCase())) {
      // Map keywords to provider names
      if (keyword.includes('chatgpt') || keyword.includes('gpt') || keyword.includes('openai')) {
        return 'chatgpt'
      }
      if (keyword.includes('claude') || keyword.includes('anthropic')) {
        return 'claude'
      }
      if (keyword.includes('gemini')) {
        return 'gemini'
      }
      if (keyword.includes('perplexity')) {
        return 'perplexity'
      }
      if (keyword.includes('copilot')) {
        return 'copilot'
      }
    }
  }

  return null
}

/**
 * Calculate engagement score using weighted formula
 * Formula: 50% × (1 - Bounce Rate) + 30% × (Session Duration / 100) + 20% × (Pages/Session / 3)
 */
export function calculateEngagementScore(
  bounceRate: number,
  avgSessionDuration: number,
  pageViewsPerSession: number
): number {
  return (
    50 * (1 - bounceRate / 100) +
    30 * (avgSessionDuration / 100) +
    20 * (pageViewsPerSession / 3)
  )
}

/**
 * Format aggregated metrics into standard structure
 */
export function formatMetrics(data: ProcessedMetrics) {
  const sessions = data.sessions || 0
  const bounceRate = sessions > 0 ? data.bounceRate / sessions : 0
  const avgSessionDuration = sessions > 0 ? data.sessionDuration / sessions : 0
  const pageViewsPerSession = sessions > 0 ? (data.pageViews || 0) / sessions : 0

  return {
    pageViewCount: data.pageViews || 0,
    totalSessions: sessions,
    bounceRate,
    bouncedSessions: Math.round((bounceRate / 100) * sessions),
    averageSessionDuration: avgSessionDuration,
    pageViewsPerSession,
    conversionRates: {},
    engagementScore: calculateEngagementScore(
      bounceRate,
      avgSessionDuration,
      pageViewsPerSession
    ),
  }
}

/**
 * Aggregate metrics by a specific dimension
 */
export function aggregateByDimension<T extends string>(
  rows: RawGA4Row[],
  dimensionIndex: number,
  metricsExtractor: (row: RawGA4Row) => {
    sessions: number
    pageViews: number
    bounceRate: number
    avgSessionDuration: number
  }
): Map<T, ProcessedMetrics> {
  const aggregated = new Map<T, ProcessedMetrics>()

  for (const row of rows) {
    const dimensionValue = row.dimensionValues?.[dimensionIndex]?.value as T
    if (!dimensionValue) continue

    const metrics = metricsExtractor(row)

    if (!aggregated.has(dimensionValue)) {
      aggregated.set(dimensionValue, {
        sessions: 0,
        pageViews: 0,
        bounceRate: 0,
        sessionDuration: 0,
        count: 0,
      })
    }

    const data = aggregated.get(dimensionValue)!
    data.sessions += metrics.sessions
    data.pageViews += metrics.pageViews
    data.bounceRate += metrics.bounceRate * metrics.sessions
    data.sessionDuration += metrics.avgSessionDuration * metrics.sessions
    data.count += 1
  }

  return aggregated
}

/**
 * Extract metrics from a GA4 row
 */
export function extractMetricsFromRow(row: RawGA4Row): {
  sessions: number
  pageViews: number
  bounceRate: number
  avgSessionDuration: number
  pageViewsPerSession: number
} {
  const metrics = row.metricValues || []

  return {
    sessions: parseInt(metrics[0]?.value || '0'),
    pageViews: parseInt(metrics[1]?.value || '0'),
    bounceRate: parseFloat(metrics[2]?.value || '0'),
    avgSessionDuration: parseFloat(metrics[3]?.value || '0'),
    pageViewsPerSession: parseFloat(metrics[4]?.value || '0'),
  }
}

/**
 * Sort and limit results
 */
export function sortAndLimit<T>(
  items: Array<{ key: T; metrics: any }>,
  sortBy: 'sessions' | 'pageViews' | 'engagementScore' = 'sessions',
  limit?: number
): Array<{ key: T; metrics: any }> {
  const sorted = items.sort((a, b) => {
    const aValue = a.metrics.totalSessions || a.metrics[sortBy] || 0
    const bValue = b.metrics.totalSessions || b.metrics[sortBy] || 0
    return bValue - aValue
  })

  return limit ? sorted.slice(0, limit) : sorted
}

/**
 * Calculate total metrics across all dimensions
 */
export function calculateTotals(aggregatedData: Map<string, ProcessedMetrics>): {
  totalSessions: number
  totalPageViews: number
  totalBounceRate: number
  totalSessionDuration: number
  rowCount: number
} {
  let totalSessions = 0
  let totalPageViews = 0
  let totalBounceRate = 0
  let totalSessionDuration = 0
  let rowCount = 0

  for (const data of aggregatedData.values()) {
    totalSessions += data.sessions
    totalPageViews += data.pageViews
    totalBounceRate += data.bounceRate
    totalSessionDuration += data.sessionDuration
    rowCount++
  }

  return {
    totalSessions,
    totalPageViews,
    totalBounceRate,
    totalSessionDuration,
    rowCount,
  }
}

