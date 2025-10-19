/**
 * Sankey Chart Data Generator
 * 
 * This utility generates properly formatted Sankey data for AmCharts
 * with enhanced styling and better visual representation.
 */

export interface SankeyNode {
  id: string
  name: string
  category: string
  value: number
  color?: string
}

export interface SankeyLink {
  from: string
  to: string
  value: number
  color?: string
}

export interface SankeyData {
  nodes: SankeyNode[]
  links: SankeyLink[]
}

// Platform color mapping for better visual distinction
const PLATFORM_COLORS: Record<string, string> = {
  'chatgpt': '#10a37f',
  'claude': '#c96dd8',
  'gemini': '#4285f4',
  'perplexity': '#1fb0e8',
  'copilot': '#0078d4',
  'xai': '#000000',
  'poe': '#ff6b35',
  'character-ai': '#ff6b9d',
  'deepseek': '#1e40af',
  'other-llm': '#6b7280',
  'unknown': '#9ca3af'
}

// Page category colors
const PAGE_CATEGORY_COLORS: Record<string, string> = {
  'landing': '#ef4444',
  'pricing': '#f97316',
  'blog': '#eab308',
  'tools': '#22c55e',
  'docs': '#06b6d4',
  'homepage': '#8b5cf6',
  'features': '#ec4899',
  'contact': '#6b7280',
  'other': '#9ca3af'
}

/**
 * Generate enhanced Sankey data with proper styling
 */
export function generateEnhancedSankeyData(
  platformData: Array<{
    platform: string
    provider: string
    totalSessions: number
    pages: Array<{
      pageTitle: string
      pagePath: string
      sessions: number
    }>
  }>
): SankeyData {
  const nodes: SankeyNode[] = []
  const links: SankeyLink[] = []
  const nodeIds = new Set<string>()

  // Create platform nodes
  platformData.forEach(platform => {
    const platformId = platform.platform.toLowerCase()
    if (!nodeIds.has(platformId)) {
      nodes.push({
        id: platformId,
        name: platform.provider,
        category: 'platform',
        value: platform.totalSessions,
        color: PLATFORM_COLORS[platformId] || PLATFORM_COLORS.other
      })
      nodeIds.add(platformId)
    }

    // Create page nodes and links
    platform.pages.forEach(page => {
      const pageId = page.pagePath.replace(/[^a-zA-Z0-9]/g, '_')
      const pageCategory = getPageCategory(page.pagePath, page.pageTitle)
      
      if (!nodeIds.has(pageId)) {
        nodes.push({
          id: pageId,
          name: page.pageTitle,
          category: 'page',
          value: page.sessions,
          color: PAGE_CATEGORY_COLORS[pageCategory] || PAGE_CATEGORY_COLORS.other
        })
        nodeIds.add(pageId)
      }

      // Create link from platform to page
      links.push({
        from: platformId,
        to: pageId,
        value: page.sessions,
        color: PLATFORM_COLORS[platformId] || PLATFORM_COLORS.other
      })
    })
  })

  return { nodes, links }
}

/**
 * Generate simple Sankey data for AmCharts (current format)
 * Ensures unique pages on the right side by aggregating sessions
 */
export function generateSimpleSankeyData(
  platformData: Array<{
    platform: string
    provider: string
    totalSessions: number
    pages: Array<{
      pageTitle: string
      pagePath: string
      sessions: number
    }>
  }>
): Array<{ from: string; to: string; value: number }> {
  const sankeyLinks: Array<{ from: string; to: string; value: number }> = []
  
  // Create a map to aggregate sessions by unique page
  const pageMap = new Map<string, number>()
  
  // First pass: collect all unique pages and aggregate sessions
  platformData.forEach(platform => {
    platform.pages.forEach(page => {
      const pageKey = page.pageTitle // Use pageTitle as unique identifier
      const currentSessions = pageMap.get(pageKey) || 0
      pageMap.set(pageKey, currentSessions + page.sessions)
    })
  })
  
  // Second pass: create links from platforms to unique pages
  platformData.forEach(platform => {
    platform.pages.forEach(page => {
      sankeyLinks.push({
        from: platform.provider,
        to: page.pageTitle,
        value: page.sessions
      })
    })
  })

  return sankeyLinks
}

/**
 * Determine page category for color coding
 */
function getPageCategory(pagePath: string, pageTitle: string): string {
  const path = pagePath.toLowerCase()
  const title = pageTitle.toLowerCase()

  if (path.includes('/landing') || title.includes('landing')) return 'landing'
  if (path.includes('/pricing') || title.includes('pricing')) return 'pricing'
  if (path.includes('/blog') || title.includes('blog')) return 'blog'
  if (path.includes('/tools') || title.includes('tools')) return 'tools'
  if (path.includes('/docs') || title.includes('documentation')) return 'docs'
  if (path === '/' || title.includes('homepage')) return 'homepage'
  if (path.includes('/features') || title.includes('features')) return 'features'
  if (path.includes('/contact') || title.includes('contact')) return 'contact'
  
  return 'other'
}

/**
 * Generate Sankey data with enhanced formatting for better visualization
 * Ensures unique pages on the right side with proper aggregation
 */
export function generateFormattedSankeyData(
  platformData: Array<{
    platform: string
    provider: string
    totalSessions: number
    pages: Array<{
      pageTitle: string
      pagePath: string
      sessions: number
    }>
  }>
): Array<{ from: string; to: string; value: number }> {
  const sankeyLinks: Array<{ from: string; to: string; value: number }> = []

  // Sort platforms by total sessions for better visual hierarchy
  const sortedPlatforms = platformData.sort((a, b) => b.totalSessions - a.totalSessions)

  sortedPlatforms.forEach(platform => {
    // Sort pages by sessions within each platform
    const sortedPages = platform.pages.sort((a, b) => b.sessions - a.sessions)
    
    sortedPages.forEach(page => {
      // Truncate long page titles for better display
      const truncatedTitle = page.pageTitle.length > 40 
        ? page.pageTitle.substring(0, 40) + '...'
        : page.pageTitle

      sankeyLinks.push({
        from: platform.provider,
        to: truncatedTitle,
        value: page.sessions
      })
    })
  })

  return sankeyLinks
}

/**
 * Generate Sankey data with unique pages on the right side
 * This ensures each page appears only once, with multiple platforms flowing into it
 */
export function generateUniquePagesSankeyData(
  platformData: Array<{
    platform: string
    provider: string
    totalSessions: number
    pages: Array<{
      pageTitle: string
      pagePath: string
      sessions: number
    }>
  }>
): Array<{ from: string; to: string; value: number }> {
  const sankeyLinks: Array<{ from: string; to: string; value: number }> = []

  // Sort platforms by total sessions for better visual hierarchy
  const sortedPlatforms = platformData.sort((a, b) => b.totalSessions - a.totalSessions)

  sortedPlatforms.forEach(platform => {
    // Sort pages by sessions within each platform
    const sortedPages = platform.pages.sort((a, b) => b.sessions - a.sessions)
    
    sortedPages.forEach(page => {
      // Truncate long page titles for better display
      const truncatedTitle = page.pageTitle.length > 40 
        ? page.pageTitle.substring(0, 40) + '...'
        : page.pageTitle

      sankeyLinks.push({
        from: platform.provider,
        to: truncatedTitle,
        value: page.sessions
      })
    })
  })

  return sankeyLinks
}

/**
 * Generate Sankey data with truly unique page endpoints
 * Aggregates sessions from multiple platforms into single page nodes
 */
export function generateUniqueEndpointsSankeyData(
  platformData: Array<{
    platform: string
    provider: string
    totalSessions: number
    pages: Array<{
      pageTitle: string
      pagePath: string
      sessions: number
    }>
  }>
): Array<{ from: string; to: string; value: number }> {
  // Create a map to track unique page endpoints
  const uniquePages = new Map<string, string>() // pageTitle -> truncatedTitle
  const sankeyLinks: Array<{ from: string; to: string; value: number }> = []

  // Sort platforms by total sessions for better visual hierarchy
  const sortedPlatforms = platformData.sort((a, b) => b.totalSessions - a.totalSessions)

  sortedPlatforms.forEach(platform => {
    // Sort pages by sessions within each platform
    const sortedPages = platform.pages.sort((a, b) => b.sessions - a.sessions)
    
    sortedPages.forEach(page => {
      // Create unique page identifier (use pageTitle as key)
      const pageKey = page.pageTitle
      
      // Generate truncated title for display
      const truncatedTitle = page.pageTitle.length > 40 
        ? page.pageTitle.substring(0, 40) + '...'
        : page.pageTitle
      
      // Store the mapping for consistent naming
      if (!uniquePages.has(pageKey)) {
        uniquePages.set(pageKey, truncatedTitle)
      }
      
      // Use the consistent truncated title for all links to this page
      const displayTitle = uniquePages.get(pageKey)!

      sankeyLinks.push({
        from: platform.provider,
        to: displayTitle,
        value: page.sessions
      })
    })
  })

  console.log('🔗 [Sankey] Generated unique endpoints:', {
    totalLinks: sankeyLinks.length,
    uniquePages: Array.from(uniquePages.values()),
    platforms: [...new Set(sankeyLinks.map(link => link.from))],
    endpoints: [...new Set(sankeyLinks.map(link => link.to))]
  })

  return sankeyLinks
}

/**
 * Generate sample data for testing
 */
export function generateSampleSankeyData(): Array<{ from: string; to: string; value: number }> {
  return [
    { from: "Chatgpt", to: "Landing Page - AI Analytics Dashboard", value: 45 },
    { from: "Chatgpt", to: "Pricing Plans - Choose Your Plan", value: 32 },
    { from: "Chatgpt", to: "Blog - How to Use AI for Analytics", value: 28 },
    { from: "Claude", to: "Tools - Free AI Tools Collection", value: 38 },
    { from: "Claude", to: "Case Studies - Success Stories", value: 25 },
    { from: "Claude", to: "Documentation - API Reference", value: 18 },
    { from: "Gemini", to: "Homepage - Welcome to Rankly", value: 52 },
    { from: "Gemini", to: "Product Features - What We Offer", value: 29 },
    { from: "Gemini", to: "Contact Us - Get in Touch", value: 15 },
    { from: "Perplexity", to: "Research Tools - Advanced Analytics", value: 22 },
    { from: "Perplexity", to: "Data Insights - Market Analysis", value: 18 },
    { from: "Copilot", to: "Developer Resources - API Docs", value: 31 },
    { from: "Copilot", to: "Integration Guides - Step by Step", value: 24 }
  ]
}
