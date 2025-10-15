import React from 'react'
import { Skeleton } from '@/components/ui/skeleton'

interface UnifiedCardSkeletonProps {
  type?: 'table' | 'chart' | 'mixed' | 'line' | 'bar'
  tableColumns?: number
  tableRows?: number
  chartType?: 'line' | 'bar'
  className?: string
}

export function UnifiedCardSkeleton({ 
  type = 'table', 
  tableColumns = 4, 
  tableRows = 5,
  chartType = 'bar',
  className 
}: UnifiedCardSkeletonProps) {
  const renderTableSkeleton = () => (
    <div className="space-y-4">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      
      {/* Table Header */}
      <div className="grid gap-4 border-b border-border/60 pb-3" style={{ gridTemplateColumns: `repeat(${tableColumns}, 1fr)` }}>
        {Array.from({ length: tableColumns }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </div>
      
      {/* Table Rows */}
      {Array.from({ length: tableRows }).map((_, rowIndex) => (
        <div key={rowIndex} className="grid gap-4 py-3 border-b border-border/30 last:border-b-0" style={{ gridTemplateColumns: `repeat(${tableColumns}, 1fr)` }}>
          {Array.from({ length: tableColumns }).map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-4 w-16" />
          ))}
        </div>
      ))}
    </div>
  )

  const renderChartSkeleton = () => (
    <div className="space-y-4">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      
      {/* Chart Area */}
      <div className="h-64 bg-gray-50 dark:bg-gray-900/20 rounded-lg p-4">
        <div className="h-full flex items-end justify-between gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 flex-1">
              <Skeleton className="w-full bg-gray-200 dark:bg-gray-700 rounded-t-sm" style={{ height: `${Math.random() * 100 + 50}px` }} />
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const renderLineChartSkeleton = () => (
    <div className="space-y-4">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      
      {/* Line Chart Area */}
      <div className="h-64 bg-gray-50 dark:bg-gray-900/20 rounded-lg p-4">
        <Skeleton className="h-full w-full rounded" />
      </div>
    </div>
  )

  const renderMixedSkeleton = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      
      {/* Two Column Layout */}
      <div className="grid grid-cols-2 gap-8">
        {/* Left: Chart */}
        <div className="space-y-4">
          <div className="h-64 bg-gray-50 dark:bg-gray-900/20 rounded-lg p-4">
            <div className="h-full flex items-end justify-between gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2 flex-1">
                  <Skeleton className="w-full bg-gray-200 dark:bg-gray-700 rounded-t-sm" style={{ height: `${Math.random() * 100 + 50}px` }} />
                  <Skeleton className="h-4 w-12" />
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Right: Table */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-6 w-16" />
          </div>
          
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex justify-between items-center py-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4 rounded-sm" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-4 w-8" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  const renderContent = () => {
    switch (type) {
      case 'table':
        return renderTableSkeleton()
      case 'chart':
        return chartType === 'line' ? renderLineChartSkeleton() : renderChartSkeleton()
      case 'line':
        return renderLineChartSkeleton()
      case 'bar':
        return renderChartSkeleton()
      case 'mixed':
        return renderMixedSkeleton()
      default:
        return renderTableSkeleton()
    }
  }

  return (
    <div className={className}>
      {renderContent()}
    </div>
  )
}