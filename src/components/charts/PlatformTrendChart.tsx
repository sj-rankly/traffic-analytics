'use client'

import { TrendingUp } from "lucide-react"
import { CartesianGrid, Line, LineChart, XAxis } from 'recharts'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { useQuery } from '@tanstack/react-query'

interface PlatformTrendChartProps {
  dateRange: string
}

const chartConfig = {
  'Organic Search': {
    label: 'Organic Search',
    color: '#10b981', // Emerald green
  },
  'Direct': {
    label: 'Direct',
    color: '#f59e0b', // Amber
  },
  'Social': {
    label: 'Social',
    color: '#ef4444', // Red
  },
  'Paid Search': {
    label: 'Paid Search',
    color: '#8b5cf6', // Purple
  },
  'Referral': {
    label: 'Referral',
    color: '#06b6d4', // Cyan
  },
  'LLM': {
    label: 'LLM',
    color: '#3b82f6', // Blue
  },
  'Other': {
    label: 'Other',
    color: '#6b7280', // Gray
  },
} satisfies ChartConfig

export function PlatformTrendChart({ dateRange }: PlatformTrendChartProps) {
  const { data: trendData, isLoading, isError, error } = useQuery({
    queryKey: ['platformTrends', dateRange],
    queryFn: async () => {
      console.log('📈 [PlatformTrendChart] Fetching trend data for dateRange:', dateRange)
      
      const response = await fetch(`/api/ga4/platform-trends?dateRange=${encodeURIComponent(dateRange)}`, {
        credentials: 'include'
      })
      
      console.log('📈 [PlatformTrendChart] Response status:', response.status)
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error('❌ [PlatformTrendChart] API failed:', errorData)
        throw new Error(errorData.error || 'Failed to fetch platform trends')
      }
      
      const result = await response.json()
      console.log('✅ [PlatformTrendChart] API Response:', result)
      
      if (!result.success || !result.data) {
        console.error('❌ [PlatformTrendChart] Invalid response format:', result)
        throw new Error('Invalid response format')
      }
      
      console.log('✅ [PlatformTrendChart] Real data loaded:', { dataPoints: result.data.length })
      return result.data
    },
  })

  console.log('🔍 Chart component state:', { trendData, isLoading, isError, error })
  console.log('🔍 Chart data structure:', trendData)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading trend data...</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center h-full text-center text-destructive">
        <p>Error loading trend data: {error?.message}</p>
      </div>
    )
  }

  if (!trendData || trendData.length === 0) {
    console.log('🔍 No trend data - trendData:', trendData)
    return (
      <div className="flex items-center justify-center h-full text-center text-muted-foreground">
        <p>No trend data available for the selected period.</p>
        <p className="text-xs mt-2">Debug: trendData = {JSON.stringify(trendData)}</p>
      </div>
    )
  }

  // Get data keys for rendering lines
  const dataKeys = Object.keys(chartConfig)
  
  // Calculate total sessions for the footer
  const totalSessions = trendData.reduce((sum: number, day: any) => {
    return sum + Object.values(day).reduce((daySum: number, value: any) => {
      return daySum + (typeof value === 'number' ? value : 0)
    }, 0)
  }, 0)

  console.log('🔍 Data keys:', dataKeys)

  return (
    <div className="h-full w-full">
      {/* Color Legend */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mb-4">
        {dataKeys.map((key) => {
          const config = chartConfig[key as keyof typeof chartConfig]
          return (
            <div key={key} className="flex items-center gap-1">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: config.color }}
              />
              <span className="text-xs text-foreground">{config.label}</span>
            </div>
          )
        })}
      </div>
      
      <ChartContainer config={chartConfig} className="h-full w-full min-h-[200px]">
        <LineChart
          accessibilityLayer
          data={trendData}
          margin={{
            left: 12,
            right: 12,
            top: 12,
            bottom: 12,
          }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value) => {
              // Handle both date strings and objects
              if (typeof value === 'string') {
                return value
              }
              return value
            }}
          />
          <ChartTooltip 
            cursor={false} 
            content={<ChartTooltipContent />} 
          />
          {dataKeys.map((key) => (
            <Line
              key={key}
              dataKey={key}
              type="monotone"
              stroke={chartConfig[key as keyof typeof chartConfig].color}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      </ChartContainer>
      
      {/* Footer with trend info */}
      <div className="flex w-full items-start gap-2 text-sm mt-4">
        <div className="grid gap-2">
          <div className="flex items-center gap-2 leading-none font-medium">
            Traffic trends for {dateRange} <TrendingUp className="h-4 w-4" />
          </div>
          <div className="text-muted-foreground flex items-center gap-2 leading-none">
            Total {totalSessions.toLocaleString()} sessions across all sources
          </div>
        </div>
      </div>
    </div>
  )
}