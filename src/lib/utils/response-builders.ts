/**
 * Response Builder Utilities
 * Modular functions for building API responses
 */

import {
  ReportOverviewResponse,
  ReportTrafficSourceResponse,
  ReportTrafficOverTimeResponse,
  ReportTrafficBreakdownResponse,
  ReportTrafficPagesResponse,
  TrafficSourceItem,
  BreakdownItem,
  TrafficPageItem,
  PageClassification,
} from '@/types/api/llm-traffic'
import { LLM_PROVIDERS } from '@/lib/constants/llm-traffic'

/**
 * Build overview response from report data
 */
export function buildOverviewResponse(data: any): ReportOverviewResponse {
  const totalSessions = data.llmTrafficData.totalMetrics.totalSessions
  const topProvider = data.llmTrafficData.providerMetrics.sort((a: any, b: any) =>
    b.metrics.totalSessions - a.metrics.totalSessions
  )[0]

  return {
    keyInsights: {
      title: 'Traffic Insights',
      description: data.llmAnalysis.summary,
    },
    summary: {
      sessions: { metric: totalSessions, total: `${totalSessions}` },
      conversionRate: { metric: 0, total: '0%' },
      bestPlatform: {
        metric: topProvider?.provider || 'N/A',
        total: topProvider?.provider || 'N/A',
      },
      totalPages: {
        metric: data.pageClassifications.length,
        total: `${data.pageClassifications.length}`,
      },
    },
  }
}

/**
 * Build traffic source response from report data
 */
export function buildTrafficSourceResponse(data: any): ReportTrafficSourceResponse {
  const trafficSources: TrafficSourceItem[] = data.llmTrafficData.providerMetrics.map(
    (p: any) => ({
      title: p.provider,
      sessions: p.metrics.totalSessions,
      trafficShare:
        (p.metrics.totalSessions / data.llmTrafficData.totalMetrics.totalSessions) * 100,
      engagementScore: p.metrics.engagementScore,
      conversions: 0,
      bounceRate: p.metrics.bounceRate,
      sessionTime: Math.round(p.metrics.averageSessionDuration),
      pagePerSession: p.metrics.pageViewsPerSession,
    })
  )

  return {
    data: trafficSources,
    keyInsight: data.llmAnalysis.keyInsights[0] || 'No insights available',
  }
}

/**
 * Build traffic over time response from report data
 */
export function buildTrafficOverTimeResponse(data: any): ReportTrafficOverTimeResponse {
  const dateRange = data.llmTrafficData.datewiseMetrics.map((d: any) => d.date)
  const providerData = LLM_PROVIDERS.map((provider) => ({
    title: provider,
    value: data.llmTrafficData.datewiseMetrics.map((d: any) => {
      const providerMetric = d.data.find((p: any) => p.provider === provider)
      return providerMetric?.metrics.totalSessions || 0
    }),
  }))

  const engagement = data.llmTrafficData.providerMetrics.map((p: any) => ({
    title: p.provider,
    conversionRate: 0,
    sessions: p.metrics.totalSessions,
    sessionTime: Math.round(p.metrics.averageSessionDuration),
    share: (p.metrics.totalSessions / data.llmTrafficData.totalMetrics.totalSessions) * 100,
    bounceRate: p.metrics.bounceRate,
  }))

  return {
    trafficOverTime: {
      dateRange,
      data: providerData,
      keyInsight: 'Traffic trends over time',
    },
    engagement,
  }
}

/**
 * Build traffic breakdown response from report data
 */
export function buildTrafficBreakdownResponse(data: any): ReportTrafficBreakdownResponse {
  const totalSessions = data.llmTrafficData.totalMetrics.totalSessions

  const engagementScore: BreakdownItem[] = data.llmTrafficData.providerMetrics.map((p: any) => ({
    title: p.provider,
    value: Math.round(p.metrics.engagementScore),
    share: (p.metrics.totalSessions / totalSessions) * 100,
  }))

  const deviceType: BreakdownItem[] = data.llmTrafficData.deviceMetrics.map((d: any) => ({
    title: d.device,
    value: d.metrics.totalSessions,
    share: (d.metrics.totalSessions / totalSessions) * 100,
  }))

  const geographyDistribution: BreakdownItem[] = data.llmTrafficData.countryMetrics
    .slice(0, 10)
    .map((c: any) => ({
      title: c.country,
      value: c.metrics.totalSessions,
      share: (c.metrics.totalSessions / totalSessions) * 100,
    }))

  return {
    engagementScore,
    deviceType,
    geographyDistribution,
  }
}

/**
 * Build traffic pages response from report data
 */
export function buildTrafficPagesResponse(
  data: any,
  offset: number,
  limit: number
): ReportTrafficPagesResponse {
  const allPages: TrafficPageItem[] = data.pageClassifications.map(
    (classification: PageClassification) => {
      const pageMetrics = data.llmTrafficData.pageUrlMetrics.find(
        (p: any) => p.pageUrl === classification.url
      )

      return {
        title: classification.title,
        sessions: pageMetrics?.metrics.totalSessions || 0,
        pageType: classification.pageType,
        contentType: classification.contentType,
        bounceRate: Math.round(pageMetrics?.metrics.bounceRate || 0),
        sessionTime: Math.round(pageMetrics?.metrics.averageSessionDuration || 0),
      }
    }
  )

  const paginatedPages = allPages.slice(offset, offset + limit)

  return {
    page: {
      limit,
      offset,
      hasNext: offset + limit < allPages.length,
      totalPages: allPages.length,
      data: paginatedPages,
    },
    keyInsight: 'Top performing pages',
  }
}

