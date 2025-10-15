/**
* Platforms Tab - Rankly Design System
*
* Shows LLM platform performance with Rankly's design patterns
*/

'use client'

import type { Range } from '@/types/traffic'
import { UnifiedPlatformSplitSection } from './UnifiedPlatformSplitSection'
import { UnifiedPlatformsSplitSection } from './UnifiedPlatformsSplitSection'
import { UnifiedPlatformsPerformanceSection } from './UnifiedPlatformsPerformanceSection'

interface PlatformsTabProps {
  range: Range
  realLLMData?: any
  dateRange?: string
  isLoading?: boolean
}

export function PlatformsTab({ range, realLLMData, dateRange = '30 days', isLoading = false }: PlatformsTabProps) {
  return (
    <div className="space-y-6">
      {/* Traffic Split Section */}
      <UnifiedPlatformSplitSection realLLMData={realLLMData} dateRange={dateRange} isLoading={isLoading} />

      {/* Platforms Split Section */}
      <UnifiedPlatformsSplitSection realLLMData={realLLMData} dateRange={dateRange} isLoading={isLoading} />

      {/* Platforms Performance Section */}
      <UnifiedPlatformsPerformanceSection realLLMData={realLLMData} isLoading={isLoading} />
    </div>
  )
}