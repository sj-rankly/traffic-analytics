'use client'

import { useState } from 'react'
import { UnifiedCard, UnifiedCardContent } from '@/components/ui/unified-card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ArrowUp, ArrowDown, Info, Settings, ChevronDown, TrendingUp, BarChart, PieChart as PieChartIcon } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Label } from 'recharts'
import { LLMPlatformTrendChart } from '@/components/charts/LLMPlatformTrendChart'

interface UnifiedPlatformsSplitSectionProps {
  realLLMData?: any
  dateRange?: string
  isLoading?: boolean
}

// Function to get the domain for each LLM platform for favicon fetching
function getLLMDomain(platform: string): string {
  switch (platform) {
    case 'ChatGPT':
      return 'chatgpt.com'
    case 'Claude':
      return 'claude.ai'
    case 'Gemini':
      return 'gemini.google.com'
    case 'Other LLM':
      return 'openai.com' // Fallback to OpenAI for other LLMs
    default:
      return 'openai.com'
  }
}

function UnifiedPlatformsSplitSection({ realLLMData, dateRange = '30 days', isLoading = false }: UnifiedPlatformsSplitSectionProps) {
  const [activeIndex, setActiveIndex] = useState(-1)
  const [chartType, setChartType] = useState<'trend' | 'donut' | 'bar'>('trend')
  const [hoveredBar, setHoveredBar] = useState<{ name: string; score: string; x: number; y: number } | null>(null)

  // Use real LLM platform data
  console.log('🔍 UnifiedPlatformsSplitSection received realLLMData:', realLLMData)
  const llmPlatformsData = realLLMData?.data?.platforms || []
  const totalLLMSessions = realLLMData?.data?.summary?.totalLLMSessions || 0
  
  // Transform LLM data into platform split format
  const platformSplitData = llmPlatformsData.map((platform: any, index: number) => ({
    id: index,
    name: platform.platform,
    value: totalLLMSessions > 0 ? (platform.sessions / totalLLMSessions) * 100 : 0,
    sessions: platform.sessions,
    color: `hsl(var(--chart-${index + 1}))`,
  }))

  // Create rankings from LLM platforms
  const rankings = llmPlatformsData
    .map((platform: any, index: number) => ({
      rank: index + 1,
      name: platform.platform,
      sessions: platform.sessions,
      percentage: totalLLMSessions > 0 ? ((platform.sessions / totalLLMSessions) * 100).toFixed(1) + '%' : '0.0%'
    }))
    .sort((a: any, b: any) => b.sessions - a.sessions)
  
  console.log('🔍 UnifiedPlatformsSplitSection processed data:', {
    platformSplitData,
    rankings,
    totalLLMSessions,
    hasData: platformSplitData.length > 0
  })

  // Show loading skeleton if loading
  if (isLoading) {
    return (
      <div className="w-full space-y-4">
        <UnifiedCard className="w-full">
          <UnifiedCardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="space-y-2">
                <div className="h-6 w-40 bg-muted animate-pulse rounded" />
                <div className="h-4 w-72 bg-muted animate-pulse rounded" />
              </div>
            </div>
            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-7 h-80 bg-muted animate-pulse rounded" />
              <div className="col-span-5 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 bg-muted animate-pulse rounded" />
                ))}
              </div>
            </div>
          </UnifiedCardContent>
        </UnifiedCard>
      </div>
    )
  }

  // Show message if no data available
  if (platformSplitData.length === 0) {
    return (
      <div className="w-full space-y-4">
        {/* Main Content Box */}
        <UnifiedCard className="w-full">
          <UnifiedCardContent className="p-6">
            {/* Header Section - Inside the card */}
            <div className="flex items-center justify-between mb-6">
              <div className="space-y-1">
                <h2 className="text-xl font-semibold leading-none tracking-tight text-foreground">Platforms Split</h2>
                <p className="text-sm text-muted-foreground">Percentage share of traffic from each LLM platform</p>
              </div>
            </div>
            
            <div className="flex items-center justify-center h-64">
              <div className="text-center space-y-2">
                <p className="text-muted-foreground">No LLM platform data available. Please connect your Google Analytics account and sync data.</p>
              </div>
            </div>
          </UnifiedCardContent>
        </UnifiedCard>
      </div>
    )
  }

  // Get the top platform for display
  const topPlatform = platformSplitData[0]
  const topPlatformShare = topPlatform?.value || 0

  return (
    <div className="w-full space-y-4">
      {/* Main Content Box */}
      <UnifiedCard className="w-full">
        <UnifiedCardContent className="p-6">
          {/* Header Section - Inside the card */}
          <div className="flex items-center justify-between mb-6">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold leading-none tracking-tight text-foreground">Platforms Split</h2>
              <p className="text-sm text-muted-foreground">Percentage share of traffic from each LLM platform</p>
            </div>
          </div>
          {/* Container with full-height divider */}
          <div className="relative">
            {/* Full-height vertical divider touching top and bottom */}
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border/60 transform -translate-x-1/2"></div>
            
            <div className="grid grid-cols-2 gap-8">
              
              {/* Left Section: Chart */}
              <div className="space-y-4 relative">
                {/* Chart Config Dropdown - Top Right of Left Split Section */}
                <div className="absolute top-0 right-0 z-50 pointer-events-auto">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="body-text bg-background border-border shadow-md hover:bg-muted"
                      >
                        <Settings className="mr-2 h-4 w-4" />
                        Chart Config
                        <ChevronDown className="ml-2 h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-full">
                      <DropdownMenuItem onClick={() => setChartType('trend')}>
                        <TrendingUp className="mr-2 h-4 w-4" />
                        Trend Chart
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setChartType('donut')}>
                        <PieChartIcon className="mr-2 h-4 w-4" />
                        Donut Chart
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setChartType('bar')}>
                        <BarChart className="mr-2 h-4 w-4" />
                        Bar Chart
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Title and Score Display */}
                <div className="space-y-2">
                  <div className="flex items-baseline gap-3">
                    <div className="metric text-xl font-semibold text-foreground">{topPlatformShare.toFixed(1)}%</div>
                    <Badge variant="outline" className="caption h-5 px-2 border-blue-500 text-blue-500 bg-blue-500/10">
                      {topPlatform?.name || 'N/A'}
                    </Badge>
                  </div>
                </div>

                {/* Contained Chart */}
                <div className="relative h-64 bg-gray-50 dark:bg-gray-900/20 rounded-lg p-4">
                  {chartType === 'trend' && (
                              <LLMPlatformTrendChart dateRange={dateRange} />
                  )}

                  {chartType === 'bar' && (
                    <>
                      {/* Y-axis labels on the left */}
                      <div className="absolute left-2 top-4 bottom-3 flex flex-col justify-between caption text-muted-foreground">
                        <span>{Math.max(...platformSplitData.map((p: any) => p.value)).toFixed(1)}%</span>
                        <span>{(Math.max(...platformSplitData.map((p: any) => p.value)) * 0.75).toFixed(1)}%</span>
                        <span>{(Math.max(...platformSplitData.map((p: any) => p.value)) * 0.5).toFixed(1)}%</span>
                        <span>{(Math.max(...platformSplitData.map((p: any) => p.value)) * 0.25).toFixed(1)}%</span>
                        <span>0%</span>
                      </div>
                      
                      {/* Chart bars area */}
                      <div className="ml-10 h-full flex items-end justify-between relative">
                        {platformSplitData.map((platform: any, index: number) => (
                          <div 
                            key={platform.name} 
                            className="flex flex-col items-center justify-end gap-2 flex-1 relative"
                            onMouseEnter={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect()
                              setHoveredBar({
                                name: platform.name,
                                score: `${platform.value.toFixed(1)}%`,
                                x: rect.left + rect.width / 2,
                                y: rect.top - 10
                              })
                            }}
                            onMouseLeave={() => setHoveredBar(null)}
                          >
                            {/* Value label above bar */}
                            <div className="text-xs font-medium text-foreground">
                              {platform.value.toFixed(1)}%
                            </div>
                            
                            {/* Vertical Bar */}
                            <div 
                              className="w-4 rounded-t-sm transition-all duration-300 hover:opacity-80 cursor-pointer"
                              style={{
                                height: `${(platform.value / Math.max(...platformSplitData.map((p: any) => p.value))) * 180}px`,
                                minHeight: '4px',
                                backgroundColor: platform.color
                              }}
                            />
                            
                            {/* Platform name below bar */}
                            <div className="w-16 h-6 flex items-center justify-center">
                              <span className="caption text-foreground text-center">{platform.name}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {chartType === 'donut' && (
                    <div className="h-full flex flex-col items-center justify-center relative">
                              {/* Favicon Legend for Donut Chart */}
                              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mb-4">
                                {platformSplitData.map((entry: any, index: number) => (
                                  <div key={entry.name} className="flex items-center gap-1">
                                    <img
                                      src={`https://www.google.com/s2/favicons?domain=${getLLMDomain(entry.name)}&sz=16`}
                                      alt={`${entry.name} favicon`}
                                      className="w-3 h-3 rounded-sm"
                                      onError={(e) => {
                                        // Fallback to colored dot if favicon fails to load
                                        const target = e.target as HTMLImageElement
                                        target.style.display = 'none'
                                        const fallback = document.createElement('div')
                                        fallback.className = 'w-2.5 h-2.5 rounded-full'
                                        fallback.style.backgroundColor = entry.color
                                        target.parentNode?.insertBefore(fallback, target)
                                      }}
                                    />
                                    <span className="text-xs text-foreground">{entry.name}</span>
                                  </div>
                                ))}
                              </div>
                      
                      <div className="w-48 h-48">
                        <PieChart width={192} height={192}>
                          <Pie
                            data={platformSplitData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={40}
                            outerRadius={80}
                            strokeWidth={2}
                            onMouseEnter={(data, index) => {
                              setActiveIndex(index)
                            }}
                            onMouseLeave={() => {
                              setActiveIndex(-1)
                            }}
                          >
                            {platformSplitData.map((entry: any, index: number) => (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={entry.color}
                                stroke={activeIndex === index ? '#fff' : 'none'}
                                strokeWidth={activeIndex === index ? 2 : 0}
                                style={{
                                  filter: activeIndex === index ? 'brightness(1.1)' : 'none'
                                }}
                              />
                            ))}
                            <Label
                              content={({ viewBox }) => {
                                if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                                  return (
                                    <text
                                      x={viewBox.cx}
                                      y={viewBox.cy}
                                      textAnchor="middle"
                                      dominantBaseline="middle"
                                      className="fill-foreground"
                                    >
                                      <tspan
                                        x={viewBox.cx}
                                        y={viewBox.cy}
                                        className="fill-foreground text-lg font-bold"
                                      >
                                        {Math.round(topPlatformShare)}%
                                      </tspan>
                                      <tspan
                                        x={viewBox.cx}
                                        y={(viewBox.cy || 0) + 16}
                                        className="fill-muted-foreground text-xs"
                                      >
                                        {topPlatform?.name || 'N/A'}
                                      </tspan>
                                    </text>
                                  )
                                }
                              }}
                            />
                          </Pie>
                        </PieChart>
                      </div>
                    </div>
                  )}

                  {/* Hover Card */}
                  {hoveredBar && chartType === 'bar' && (
                    <div 
                      className="fixed z-50 bg-neutral-900 dark:bg-neutral-800 border border-neutral-700 rounded-md px-3 py-2 shadow-lg pointer-events-none min-w-[200px]"
                      style={{
                        left: `${hoveredBar.x}px`,
                        top: `${hoveredBar.y}px`,
                        transform: 'translateX(-50%) translateY(-100%)'
                      }}
                    >
                      {/* Platform info */}
                      <div className="space-y-1">
                        <div className="text-white font-semibold text-sm">{hoveredBar.name}</div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-300">Share:</span>
                          <span className="text-gray-300 font-medium">{hoveredBar.score}</span>
                        </div>
                      </div>

                      {/* Pointer */}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-3 border-r-3 border-t-3 border-transparent border-t-neutral-900 dark:border-t-neutral-800"></div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Section: Horizontal Bar Chart */}
              <div className="space-y-4 pl-8 relative">
                <div className="space-y-1">
                  <h3 className="text-foreground text-sm font-medium">Platform Rankings</h3>
                  <div className="text-sm text-muted-foreground">Top {rankings.length} LLM Platforms</div>
                </div>

                {/* Horizontal Bar Chart */}
                <div className="space-y-2 pb-4 relative">
                  <Table className="w-full">
                    <TableHeader>
                      <TableRow className="border-border/60">
                        <TableHead className="caption text-muted-foreground py-2 px-3">
                          Platform
                        </TableHead>
                        <TableHead className="text-right caption text-muted-foreground py-2 px-3 w-14">
                          Share
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rankings.map((ranking: any, index: number) => {
                        const maxSessions = Math.max(...rankings.map((r: any) => r.sessions))
                        const barWidth = (ranking.sessions / maxSessions) * 100
                        // Generate consistent trend values based on index to avoid random changes
                        const trend = index % 2 === 0 ? 'up' : 'down'
                        // Different values for absolute vs percentage change
                        const absoluteChange = (index * 2 + 5) % 25 + 3 // Absolute session change (3-27)
                        const percentageChange = (index * 1.5 + 2) % 8 + 1 // Percentage point change (1-8)
                        
                        return (
                          <TableRow 
                            key={ranking.rank} 
                            className="border-border/60 hover:bg-muted/30 transition-colors"
                          >
                            <TableCell className="py-2 px-3">
                              <div className="space-y-1">
                                        {/* Platform name with favicon */}
                                        <div className="flex items-center gap-2">
                                          <img
                                            src={`https://www.google.com/s2/favicons?domain=${getLLMDomain(ranking.name)}&sz=16`}
                                            alt={`${ranking.name} favicon`}
                                            className="w-3 h-3 rounded-sm"
                                            onError={(e) => {
                                              // Fallback to colored dot if favicon fails to load
                                              const target = e.target as HTMLImageElement
                                              target.style.display = 'none'
                                              const fallback = document.createElement('div')
                                              fallback.className = 'w-2.5 h-2.5 rounded-full'
                                              fallback.style.backgroundColor = platformSplitData[index]?.color || '#6B7280'
                                              target.parentNode?.insertBefore(fallback, target)
                                            }}
                                          />
                                          <div className="flex items-center gap-1">
                                            <span className="text-xs font-medium text-foreground">
                                              {ranking.name}
                                            </span>
                                  </div>
                                </div>
                                
                                {/* Horizontal bar with absolute numbers and trend */}
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 bg-muted/30 rounded-full h-1.5 relative overflow-hidden">
                                      <div 
                                        className="h-full rounded-full transition-all duration-500"
                                        style={{ 
                                          width: `${barWidth}%`,
                                          backgroundColor: platformSplitData[index]?.color || '#6B7280'
                                        }}
                                      />
                                    </div>
                                    <div className="text-xs font-medium text-foreground min-w-[50px] text-right">
                                      {ranking.sessions.toLocaleString()}
                                      <span className="text-muted-foreground ml-1 text-[10px]">
                                        ({trend === 'up' ? '+' : '-'}{absoluteChange})
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-right py-2 px-3 w-14">
                              <div className="flex items-center justify-end gap-1">
                                <span className="text-xs text-foreground font-medium">
                                  {ranking.percentage}
                                </span>
                                <Badge 
                                  variant="outline" 
                                  className={`text-[10px] h-3 px-1 flex items-center gap-0.5 font-semibold ${
                                    trend === 'up'
                                      ? 'border-green-500 text-foreground bg-green-500/20' 
                                      : 'border-red-500 text-foreground bg-red-500/20'
                                  }`}
                                >
                                  {trend === 'up' ? (
                                    <ArrowUp className="w-2 h-2" />
                                  ) : (
                                    <ArrowDown className="w-2 h-2" />
                                  )}
                                  {percentageChange}%
                                </Badge>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </div>
        </UnifiedCardContent>
      </UnifiedCard>
    </div>
  )
}

export { UnifiedPlatformsSplitSection }
