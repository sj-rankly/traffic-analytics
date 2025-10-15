// LLM Traffic Constants

// Supported LLM providers for traffic analysis
export const LLM_PROVIDERS = [
  'chatgpt',
  'gemini',
  'claude',
  'perplexity',
  'copilot',
] as const

export type LLMProvider = (typeof LLM_PROVIDERS)[number]

// LLM detection keywords for traffic analysis
export const LLM_DETECTION_KEYWORDS = [
  'chatgpt',
  'gpt',
  'claude',
  'gemini',
  'perplexity',
  'copilot',
  'openai',
  'anthropic',
  'deepseek',
  'grok',
  'xai',
]

// Default time ranges for analysis
export const DEFAULT_TIME_RANGES = {
  '7D': 7,
  '14D': 14,
  '30D': 30,
} as const

export type DateRange = keyof typeof DEFAULT_TIME_RANGES

// Default traffic percentages for mock data
export const DEFAULT_TRAFFIC_PERCENTAGES: Record<LLMProvider, number> = {
  chatgpt: 0.0,
  gemini: 0.0,
  claude: 0.0,
  perplexity: 0.0,
  copilot: 0.0,
}

// Traffic source categories and their detection keywords
export const TRAFFIC_SOURCE_CATEGORIES = {
  LLM_TRAFFIC: {
    keywords: LLM_DETECTION_KEYWORDS,
    title: 'LLM Traffic',
  },
  ORGANIC_SEARCH: {
    keywords: [
      'google / organic',
      'bing / organic',
      'yahoo / organic',
      'duckduckgo',
      'organic',
      'search',
    ],
    title: 'Organic Search',
  },
  PAID_SEARCH: {
    keywords: [
      'google / cpc',
      'bing / cpc',
      'yahoo / cpc',
      'cpc',
      'ppc',
      'paid',
      'adwords',
      'ads',
    ],
    title: 'Paid Search',
  },
  SOCIAL: {
    keywords: [
      'facebook',
      'twitter',
      'linkedin',
      'instagram',
      'youtube',
      'tiktok',
      'pinterest',
      'snapchat',
      'social',
      'reddit',
    ],
    title: 'Social',
  },
  DIRECT: {
    keywords: ['direct', 'none', 'referral', 'email', 'newsletter', 'bookmark'],
    title: 'Direct',
  },
} as const

// Top pages limit for traffic analysis
export const TOP_PAGES_LIMIT = 20

// Page classification types
export const PAGE_TYPES = [
  'Landing',
  'Blog',
  'Feature',
  'Support',
  'Product',
  'Pricing',
  'About',
  'Contact',
  'Documentation',
  'Other',
] as const

export const CONTENT_TYPES = ['Long Form', 'Short Form', 'Interactive', 'Video'] as const

