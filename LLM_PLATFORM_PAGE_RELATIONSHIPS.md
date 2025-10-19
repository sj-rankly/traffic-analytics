# LLM Platform → Page Journey Data Relationships

## Overview
This document explains the data relationships between LLM platforms and pages in the analytics dashboard, showing how traffic flows from different AI platforms to specific pages.

## Data Flow Architecture

```
GA4 API → Pages API → JourneyTab → Sankey Chart + Breakdown
```

### 1. Data Source (GA4 API)
- **Endpoint**: `/api/ga4/pages`
- **Filter**: Only pages with LLM referrers
- **Dimensions**: `pagePath`, `pageTitle`, `pageReferrer`
- **Metrics**: `sessions`, `engagementRate`, `conversions`, etc.

### 2. Platform Detection Logic
```typescript
// From ga4-transformer.ts
function detectLLMFromReferrer(pageReferrer: string): string {
  if (!pageReferrer || pageReferrer === '(not set)') return 'unknown'
  
  const referrer = pageReferrer.toLowerCase()
  
  if (/chatgpt|openai/.test(referrer)) return 'chatgpt'
  if (/claude|anthropic/.test(referrer)) return 'claude'
  if (/gemini|bard/.test(referrer)) return 'gemini'
  if (/perplexity/.test(referrer)) return 'perplexity'
  if (/copilot|bing.*chat/.test(referrer)) return 'copilot'
  if (/xai|grok/.test(referrer)) return 'xai'
  if (/poe|quora/.test(referrer)) return 'poe'
  if (/character\.ai/.test(referrer)) return 'character-ai'
  if (/deepseek/.test(referrer)) return 'deepseek'
  
  return 'other-llm'
}
```

### 3. Data Transformation
```typescript
// Pages data structure after transformation
interface PageData {
  pagePath: string
  pageTitle: string
  platform: string
  sessions: number
  provider?: string  // This is the key field for platform detection
}
```

## Real Data Examples

### Example 1: ChatGPT Traffic
```json
{
  "platform": "chatgpt",
  "provider": "Chatgpt",
  "pages": [
    {
      "page": "Landing Page - AI Analytics Dashboard",
      "sessions": 45,
      "pagePath": "/landing/ai-analytics"
    },
    {
      "page": "Pricing Plans - Choose Your Plan",
      "sessions": 32,
      "pagePath": "/pricing"
    },
    {
      "page": "Blog - How to Use AI for Analytics",
      "sessions": 28,
      "pagePath": "/blog/ai-analytics-guide"
    }
  ],
  "totalSessions": 105
}
```

### Example 2: Claude Traffic
```json
{
  "platform": "claude",
  "provider": "Claude",
  "pages": [
    {
      "page": "Tools - Free AI Tools Collection",
      "sessions": 38,
      "pagePath": "/tools"
    },
    {
      "page": "Case Studies - Success Stories",
      "sessions": 25,
      "pagePath": "/case-studies"
    },
    {
      "page": "Documentation - API Reference",
      "sessions": 18,
      "pagePath": "/docs/api"
    }
  ],
  "totalSessions": 81
}
```

### Example 3: Gemini Traffic
```json
{
  "platform": "gemini",
  "provider": "Gemini",
  "pages": [
    {
      "page": "Homepage - Welcome to Rankly",
      "sessions": 52,
      "pagePath": "/"
    },
    {
      "page": "Product Features - What We Offer",
      "sessions": 29,
      "pagePath": "/features"
    },
    {
      "page": "Contact Us - Get in Touch",
      "sessions": 15,
      "pagePath": "/contact"
    }
  ],
  "totalSessions": 96
}
```

## Sankey Chart Data Structure

### Input Format for AmCharts Sankey
```typescript
const sankeyData = [
  { from: "Chatgpt", to: "Landing Page - AI Analytics Dashboard", value: 45 },
  { from: "Chatgpt", to: "Pricing Plans - Choose Your Plan", value: 32 },
  { from: "Chatgpt", to: "Blog - How to Use AI for Analytics", value: 28 },
  { from: "Claude", to: "Tools - Free AI Tools Collection", value: 38 },
  { from: "Claude", to: "Case Studies - Success Stories", value: 25 },
  { from: "Gemini", to: "Homepage - Welcome to Rankly", value: 52 },
  { from: "Gemini", to: "Product Features - What We Offer", value: 29 }
]
```

## Console Debug Output

### Sample Console Logs
```
📍 [JourneyTab] Page 0: {
  platform: "chatgpt",
  pageTitle: "Landing Page - AI Analytics Dashboard",
  pagePath: "/landing/ai-analytics",
  sessions: 45,
  provider: "Chatgpt",
  rawPage: { ... }
}

🎯 [JourneyTab] Sankey data prepared: {
  totalLinks: 26,
  links: [
    { from: "Chatgpt", to: "Landing Page - AI Analytics Dashboard", value: 45 },
    { from: "Claude", to: "Tools - Free AI Tools Collection", value: 38 }
  ],
  platforms: ["Chatgpt", "Claude", "Gemini"],
  pages: ["Landing Page - AI Analytics Dashboard", "Tools - Free AI Tools Collection"],
  totalPages: 15,
  totalPlatforms: 3
}

📊 [JourneyTab] DETAILED PLATFORM → PAGE BREAKDOWN:

🤖 CHATGPT (105 total sessions):
  1. Landing Page - AI Analytics Dashboard - 45 sessions
  2. Pricing Plans - Choose Your Plan - 32 sessions
  3. Blog - How to Use AI for Analytics - 28 sessions

🤖 CLAUDE (81 total sessions):
  1. Tools - Free AI Tools Collection - 38 sessions
  2. Case Studies - Success Stories - 25 sessions
  3. Documentation - API Reference - 18 sessions

🤖 GEMINI (96 total sessions):
  1. Homepage - Welcome to Rankly - 52 sessions
  2. Product Features - What We Offer - 29 sessions
  3. Contact Us - Get in Touch - 15 sessions
```

## Key Data Points

### Platform Detection Patterns
- **ChatGPT**: `chatgpt`, `openai` in referrer
- **Claude**: `claude`, `anthropic` in referrer  
- **Gemini**: `gemini`, `bard` in referrer
- **Perplexity**: `perplexity` in referrer
- **Copilot**: `copilot`, `bing.*chat` in referrer
- **Other LLMs**: Various patterns for other AI platforms

### Session Distribution
- **High Traffic Pages**: Homepage, Landing Pages, Tools
- **Medium Traffic Pages**: Blog Posts, Case Studies, Documentation
- **Low Traffic Pages**: Contact, Support, Legal Pages

### Platform Preferences
- **ChatGPT Users**: Prefer landing pages and pricing
- **Claude Users**: Prefer tools and case studies
- **Gemini Users**: Prefer homepage and features

## Troubleshooting

### Common Issues
1. **"Unknown" Platform**: Check if `pageReferrer` is empty or "(not set)"
2. **Missing Data**: Verify GA4 API filters are working
3. **Chart Not Loading**: Check AmCharts script loading and data format

### Debug Steps
1. Check console for `📍 [JourneyTab] Page` logs
2. Verify `🎯 [JourneyTab] Sankey data prepared` output
3. Look for `📊 [JourneyTab] DETAILED PLATFORM → PAGE BREAKDOWN`

## File Locations
- **JourneyTab Component**: `src/components/tabs/journey/JourneyTab.tsx`
- **Pages API**: `src/app/api/ga4/pages/route.ts`
- **Data Transformer**: `src/lib/utils/ga4-transformer.ts`
- **This Reference**: `LLM_PLATFORM_PAGE_RELATIONSHIPS.md`
