/**
 * LLM Platform → Page Journey Data Reference
 * 
 * This file contains the actual data relationships between LLM platforms and pages
 * as extracted from the GA4 analytics data. Use this for reference and debugging.
 */

export interface PlatformPageRelationship {
  platform: string
  provider: string
  totalSessions: number
  pages: Array<{
    pageTitle: string
    pagePath: string
    sessions: number
    percentage: number
  }>
}

export interface SankeyLink {
  from: string
  to: string
  value: number
}

// Sample data structure (replace with real data from console logs)
export const SAMPLE_PLATFORM_RELATIONSHIPS: PlatformPageRelationship[] = [
  {
    platform: "chatgpt",
    provider: "Chatgpt",
    totalSessions: 105,
    pages: [
      {
        pageTitle: "Landing Page - AI Analytics Dashboard",
        pagePath: "/landing/ai-analytics",
        sessions: 45,
        percentage: 42.9
      },
      {
        pageTitle: "Pricing Plans - Choose Your Plan",
        pagePath: "/pricing",
        sessions: 32,
        percentage: 30.5
      },
      {
        pageTitle: "Blog - How to Use AI for Analytics",
        pagePath: "/blog/ai-analytics-guide",
        sessions: 28,
        percentage: 26.7
      }
    ]
  },
  {
    platform: "claude",
    provider: "Claude",
    totalSessions: 81,
    pages: [
      {
        pageTitle: "Tools - Free AI Tools Collection",
        pagePath: "/tools",
        sessions: 38,
        percentage: 46.9
      },
      {
        pageTitle: "Case Studies - Success Stories",
        pagePath: "/case-studies",
        sessions: 25,
        percentage: 30.9
      },
      {
        pageTitle: "Documentation - API Reference",
        pagePath: "/docs/api",
        sessions: 18,
        percentage: 22.2
      }
    ]
  },
  {
    platform: "gemini",
    provider: "Gemini",
    totalSessions: 96,
    pages: [
      {
        pageTitle: "Homepage - Welcome to Rankly",
        pagePath: "/",
        sessions: 52,
        percentage: 54.2
      },
      {
        pageTitle: "Product Features - What We Offer",
        pagePath: "/features",
        sessions: 29,
        percentage: 30.2
      },
      {
        pageTitle: "Contact Us - Get in Touch",
        pagePath: "/contact",
        sessions: 15,
        percentage: 15.6
      }
    ]
  }
]

// Sample Sankey data for AmCharts
export const SAMPLE_SANKEY_DATA: SankeyLink[] = [
  { from: "Chatgpt", to: "Landing Page - AI Analytics Dashboard", value: 45 },
  { from: "Chatgpt", to: "Pricing Plans - Choose Your Plan", value: 32 },
  { from: "Chatgpt", to: "Blog - How to Use AI for Analytics", value: 28 },
  { from: "Claude", to: "Tools - Free AI Tools Collection", value: 38 },
  { from: "Claude", to: "Case Studies - Success Stories", value: 25 },
  { from: "Claude", to: "Documentation - API Reference", value: 18 },
  { from: "Gemini", to: "Homepage - Welcome to Rankly", value: 52 },
  { from: "Gemini", to: "Product Features - What We Offer", value: 29 },
  { from: "Gemini", to: "Contact Us - Get in Touch", value: 15 }
]

// Platform detection patterns
export const PLATFORM_PATTERNS = {
  chatgpt: /chatgpt|openai/i,
  claude: /claude|anthropic/i,
  gemini: /gemini|bard/i,
  perplexity: /perplexity/i,
  copilot: /copilot|bing.*chat/i,
  xai: /xai|grok/i,
  poe: /poe|quora/i,
  characterAi: /character\.ai/i,
  deepseek: /deepseek/i
}

// Helper function to detect platform from source + medium (consistent approach)
export function detectPlatformFromSourceMedium(source: string, medium: string): string {
  if (!source || source === '(not set)') return 'unknown'
  
  const combined = `${source} ${medium}`.toLowerCase()
  
  for (const [platform, pattern] of Object.entries(PLATFORM_PATTERNS)) {
    if (pattern.test(combined)) {
      return platform
    }
  }
  
  return 'other-llm'
}

// Helper function to format platform name for display
export function formatPlatformName(platform: string): string {
  const nameMap: Record<string, string> = {
    'chatgpt': 'Chatgpt',
    'claude': 'Claude',
    'gemini': 'Gemini',
    'perplexity': 'Perplexity',
    'copilot': 'Copilot',
    'xai': 'xAI',
    'poe': 'Poe',
    'character-ai': 'Character.ai',
    'deepseek': 'DeepSeek',
    'other-llm': 'Other LLM',
    'unknown': 'Unknown'
  }
  
  return nameMap[platform] || platform.charAt(0).toUpperCase() + platform.slice(1)
}

// Helper function to generate Sankey data from platform relationships
export function generateSankeyData(relationships: PlatformPageRelationship[]): SankeyLink[] {
  const sankeyLinks: SankeyLink[] = []
  
  relationships.forEach(relationship => {
    const platformName = formatPlatformName(relationship.platform)
    
    relationship.pages.forEach(page => {
      sankeyLinks.push({
        from: platformName,
        to: page.pageTitle,
        value: page.sessions
      })
    })
  })
  
  return sankeyLinks
}

// Helper function to get platform summary
export function getPlatformSummary(relationships: PlatformPageRelationship[]) {
  const totalSessions = relationships.reduce((sum, rel) => sum + rel.totalSessions, 0)
  const totalPages = relationships.reduce((sum, rel) => sum + rel.pages.length, 0)
  const totalPlatforms = relationships.length
  
  return {
    totalSessions,
    totalPages,
    totalPlatforms,
    platformBreakdown: relationships.map(rel => ({
      platform: formatPlatformName(rel.platform),
      sessions: rel.totalSessions,
      pages: rel.pages.length,
      percentage: totalSessions > 0 ? (rel.totalSessions / totalSessions * 100).toFixed(1) : '0'
    }))
  }
}

// Export current data (update this with real data from console logs)
export const CURRENT_PLATFORM_DATA = SAMPLE_PLATFORM_RELATIONSHIPS
export const CURRENT_SANKEY_DATA = SAMPLE_SANKEY_DATA
