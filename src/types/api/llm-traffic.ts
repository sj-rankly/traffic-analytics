// LLM Traffic API Types

export enum ReportStatus {
  INCOMPLETE = 'incomplete',
  COMPLETE = 'complete',
  FAILED = 'failed',
}

export interface ProviderMetricsData {
  pageViewCount: number
  bounceRate: number
  totalSessions: number
  bouncedSessions: number
  averageSessionDuration: number
  pageViewsPerSession: number
  conversionRates: Record<string, number>
  engagementScore: number
}

export interface ProviderMetrics {
  provider: string
  metrics: ProviderMetricsData
}

export interface DeviceMetrics {
  device: string
  metrics: ProviderMetricsData
}

export interface CountryMetrics {
  country: string
  metrics: ProviderMetricsData
}

export interface PageUrlMetrics {
  pageUrl: string
  metrics: ProviderMetricsData
}

export interface DatewiseProviderMetrics {
  provider: string
  metrics: ProviderMetricsData
}

export interface DatewiseMetrics {
  date: string
  data: DatewiseProviderMetrics[]
}

export interface TotalMetrics {
  pageViewCount: number
  totalSessions: number
  bounceRate: number
  bouncedSessions: number
  averageSessionDuration: number
  pageViewsPerSession: number
  conversionRates: Record<string, number>
  geoCount: number
  deviceCount: number
}

export interface GAData {
  providerMetrics: ProviderMetrics[]
  deviceMetrics: DeviceMetrics[]
  countryMetrics: CountryMetrics[]
  pageUrlMetrics: PageUrlMetrics[]
  datewiseMetrics: DatewiseMetrics[]
  startDate: string
  endDate: string
  rowCount: number
  totalMetrics: TotalMetrics
}

export interface AllTrafficData {
  sessionSourceMediumMetrics: any[]
  startDate: string
  endDate: string
  rowCount: number
  totalMetrics: any
}

export interface PageClassification {
  url: string
  title: string
  pageType: string
  contentType: string
}

export interface LLMAnalysisResult {
  trafficPercentageByProvider: Record<string, number>
  keyInsights: string[]
  recommendations: string[]
  summary: string
}

export interface ReportData {
  llmTrafficData: GAData
  allTrafficData: AllTrafficData
  llmAnalysis: LLMAnalysisResult
  pageClassifications: PageClassification[]
}

export interface LLMTrafficReport {
  _id: string
  url: string
  endDate: string
  status: ReportStatus
  data7d?: ReportData
  data14d?: ReportData
  clientId?: string
  processingStartedAt?: Date
  processingCompletedAt?: Date
  errorMessage?: string
  createdAt: Date
  updatedAt: Date
}

// Request/Response Types
export interface CreateReportRequest {
  url: string
  eventName: string
}

export interface CreateReportResponse {
  reportId: string
  url: string
  createdAt: Date
}

export interface ReportDetailResponse {
  reportId: string
  url: string
  endDate: string
  status: ReportStatus
  createdAt: Date
  updatedAt: Date
  processingStartedAt?: Date
  processingCompletedAt?: Date
  errorMessage?: string
}

export interface KeyInsight {
  title: string
  description: string
}

export interface MetricValue {
  metric: number | string
  total: number | string
}

export interface Summary {
  sessions: MetricValue
  conversionRate: MetricValue
  bestPlatform: MetricValue
  totalPages: MetricValue
}

export interface ReportOverviewResponse {
  keyInsights: KeyInsight
  summary: Summary
}

export interface TrafficSourceItem {
  title: string
  sessions: number
  trafficShare: number
  engagementScore: number
  conversions: number
  bounceRate: number
  sessionTime: number
  pagePerSession: number
}

export interface ReportTrafficSourceResponse {
  data: TrafficSourceItem[]
  keyInsight: string
}

export interface TrafficOverTimeData {
  title: string
  value: number[]
}

export interface TrafficOverTime {
  dateRange: string[]
  data: TrafficOverTimeData[]
  keyInsight: string
}

export interface EngagementItem {
  title: string
  conversionRate: number
  sessions: number
  sessionTime: number
  share: number
  bounceRate: number
}

export interface ReportTrafficOverTimeResponse {
  trafficOverTime: TrafficOverTime
  engagement: EngagementItem[]
}

export interface BreakdownItem {
  title: string
  value: number
  share: number
}

export interface ReportTrafficBreakdownResponse {
  engagementScore: BreakdownItem[]
  deviceType: BreakdownItem[]
  geographyDistribution: BreakdownItem[]
}

export interface TrafficPageItem {
  title: string
  sessions: number
  pageType: string
  contentType: string
  bounceRate: number
  sessionTime: number
}

export interface PageInfo {
  limit: number
  offset: number
  hasNext: boolean
  totalPages: number
  data: TrafficPageItem[]
}

export interface ReportTrafficPagesResponse {
  page: PageInfo
  keyInsight: string
}

