/**
 * EXAMPLE: How to integrate real API data into the AgentAnalyticsTab
 * 
 * This file shows how to replace mock data with real API calls.
 * Once you have Google Cloud credentials configured:
 * 
 * 1. Update index.tsx to use these hooks
 * 2. Create a report on mount or via button click
 * 3. Poll for completion
 * 4. Display real data
 */

'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  useTrafficReport,
  useReportOverview,
  useTrafficSource,
  useTrafficOverTime,
  useTrafficBreakdown,
  useTrafficPages,
} from '@/hooks/useTrafficReport'
import { DateRange } from '@/lib/constants/llm-traffic'

export function AgentAnalyticsTabIntegrated() {
  const [url, setUrl] = useState('example.com') // Replace with actual URL
  const [dateRange, setDateRange] = useState<DateRange>('7D')

  // Create and manage report
  const { reportId, status, isComplete, createReport, isCreating } = useTrafficReport(
    url,
    'user_engagement'
  )

  // Fetch data when report is complete
  const overview = useReportOverview(isComplete ? reportId : null, dateRange)
  const trafficSource = useTrafficSource(isComplete ? reportId : null, dateRange)
  const trafficOverTime = useTrafficOverTime(isComplete ? reportId : null, dateRange)
  const trafficBreakdown = useTrafficBreakdown(isComplete ? reportId : null, dateRange)
  const trafficPages = useTrafficPages(isComplete ? reportId : null, '14D', 0, 10)

  // Auto-create report on mount
  useEffect(() => {
    if (!reportId && url) {
      createReport()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (isCreating) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-lg">Creating traffic report...</p>
        </div>
      </div>
    )
  }

  if (status === 'incomplete') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-pulse rounded-full h-12 w-12 bg-blue-600 mx-auto mb-4" />
          <p className="text-lg">Processing report...</p>
          <p className="text-sm text-gray-500 mt-2">This may take 1-2 minutes</p>
        </div>
      </div>
    )
  }

  if (status === 'failed') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-lg text-red-600">Report generation failed</p>
          <Button onClick={createReport} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    )
  }

  // Report is complete - render dashboard with real data
  return (
    <div className="space-y-6">
      {/* Overview Section */}
      {overview.data && (
        <Card className="p-6">
          <h2 className="text-2xl font-bold mb-4">{overview.data.keyInsights.title}</h2>
          <p className="text-gray-600 mb-4">{overview.data.keyInsights.description}</p>

          <div className="grid grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">Sessions</p>
              <p className="text-2xl font-bold">{overview.data.summary.sessions.metric}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Conversion Rate</p>
              <p className="text-2xl font-bold">{overview.data.summary.conversionRate.total}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Best Platform</p>
              <p className="text-2xl font-bold">{overview.data.summary.bestPlatform.metric}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Pages</p>
              <p className="text-2xl font-bold">{overview.data.summary.totalPages.metric}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Traffic Source Breakdown */}
      {trafficSource.data && (
        <Card className="p-6">
          <h3 className="text-xl font-bold mb-4">Traffic Sources</h3>
          <p className="text-sm text-gray-600 mb-4">{trafficSource.data.keyInsight}</p>

          <div className="space-y-2">
            {trafficSource.data.data.map((source) => (
              <div key={source.title} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <div>
                  <p className="font-medium capitalize">{source.title}</p>
                  <p className="text-sm text-gray-500">
                    {source.sessions} sessions • {source.trafficShare.toFixed(1)}% share
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm">
                    Engagement: {source.engagementScore.toFixed(0)}
                  </p>
                  <p className="text-sm text-gray-500">
                    Bounce: {source.bounceRate.toFixed(1)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Traffic Over Time Chart */}
      {trafficOverTime.data && (
        <Card className="p-6">
          <h3 className="text-xl font-bold mb-4">Traffic Trends</h3>
          <p className="text-sm text-gray-600 mb-4">{trafficOverTime.data.trafficOverTime.keyInsight}</p>
          
          {/* Here you would render the actual chart using Recharts */}
          <div className="h-64 bg-gray-50 rounded flex items-center justify-center">
            <p className="text-gray-400">Chart would go here (use Recharts)</p>
          </div>

          {/* Engagement metrics */}
          <div className="mt-4 grid grid-cols-3 gap-4">
            {trafficOverTime.data.engagement.map((item) => (
              <div key={item.title} className="p-3 bg-gray-50 rounded">
                <p className="font-medium capitalize">{item.title}</p>
                <p className="text-sm text-gray-500">
                  {item.sessions} sessions • {item.share.toFixed(1)}%
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Traffic Breakdown */}
      {trafficBreakdown.data && (
        <div className="grid grid-cols-3 gap-6">
          {/* Device Type */}
          <Card className="p-6">
            <h4 className="text-lg font-bold mb-4">Device Type</h4>
            {trafficBreakdown.data.deviceType.map((device) => (
              <div key={device.title} className="mb-2">
                <div className="flex justify-between">
                  <span className="capitalize">{device.title}</span>
                  <span>{device.share.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{ width: `${device.share}%` }}
                  />
                </div>
              </div>
            ))}
          </Card>

          {/* Engagement Score */}
          <Card className="p-6">
            <h4 className="text-lg font-bold mb-4">Engagement Score</h4>
            {trafficBreakdown.data.engagementScore.map((item) => (
              <div key={item.title} className="mb-2">
                <div className="flex justify-between">
                  <span className="capitalize">{item.title}</span>
                  <span>{item.value}</span>
                </div>
              </div>
            ))}
          </Card>

          {/* Geography */}
          <Card className="p-6">
            <h4 className="text-lg font-bold mb-4">Top Countries</h4>
            {trafficBreakdown.data.geographyDistribution.slice(0, 5).map((geo) => (
              <div key={geo.title} className="mb-2">
                <div className="flex justify-between">
                  <span>{geo.title}</span>
                  <span>{geo.value} ({geo.share.toFixed(1)}%)</span>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* Top Pages Table */}
      {trafficPages.data && (
        <Card className="p-6">
          <h3 className="text-xl font-bold mb-4">Top Pages</h3>
          <p className="text-sm text-gray-600 mb-4">{trafficPages.data.keyInsight}</p>

          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Page</th>
                <th className="text-left py-2">Type</th>
                <th className="text-left py-2">Content</th>
                <th className="text-right py-2">Sessions</th>
                <th className="text-right py-2">Bounce Rate</th>
                <th className="text-right py-2">Avg Time</th>
              </tr>
            </thead>
            <tbody>
              {trafficPages.data.page.data.map((page, idx) => (
                <tr key={idx} className="border-b">
                  <td className="py-2">{page.title}</td>
                  <td className="py-2">{page.pageType}</td>
                  <td className="py-2">{page.contentType}</td>
                  <td className="text-right py-2">{page.sessions}</td>
                  <td className="text-right py-2">{page.bounceRate}%</td>
                  <td className="text-right py-2">{page.sessionTime}s</td>
                </tr>
              ))}
            </tbody>
          </table>

          {trafficPages.data.page.hasNext && (
            <Button className="mt-4" variant="outline">
              Load More
            </Button>
          )}
        </Card>
      )}
    </div>
  )
}

