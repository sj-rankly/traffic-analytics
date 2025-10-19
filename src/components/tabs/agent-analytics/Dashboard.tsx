'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface UserSession {
  userId: string
  email: string
  name: string
  accessToken: string
  ga4Properties: Array<{
    id: string
    displayName: string
    parent: string
  }>
  expiresAt: number
}

export default function Dashboard() {
  const [session, setSession] = useState<UserSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [ga4Data, setGa4Data] = useState<any>(null)
  const [dataLoading, setDataLoading] = useState(false)

  useEffect(() => {
    // Check session via API route
    fetch('/api/auth/session')
      .then(response => response.json())
      .then(data => {
        if (data.authenticated) {
          setSession(data)
          // Fetch GA4 data once session is confirmed
          fetchGA4Data()
        } else {
          setSession(null)
        }
      })
      .catch(error => {
        console.error('Error checking session:', error)
        setSession(null)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  const fetchGA4Data = async () => {
    setDataLoading(true)
    try {
      const response = await fetch('/api/ga4/data')
      const data = await response.json()
      if (data.success) {
        setGa4Data(data.data)
      } else {
        console.error('Failed to fetch GA4 data:', data.error)
      }
    } catch (error) {
      console.error('Error fetching GA4 data:', error)
    } finally {
      setDataLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Not Connected</h2>
          <p className="text-gray-600 mb-4">Please connect your Google Analytics account first.</p>
          <a 
            href="/api/auth/google?returnUrl=/agent-analytics"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Connect Google Analytics
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Traffic Analytics Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {session.user?.name || 'User'}!</p>
        </div>
        <Badge variant="secondary" className="px-3 py-1">
          Connected
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              Connection Status
            </CardTitle>
            <CardDescription>
              Google Analytics integration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm text-gray-600">Email: {session.user?.email || 'Loading...'}</p>
              <p className="text-sm text-gray-600">User ID: {session.user?.id || 'Loading...'}</p>
              <p className="text-sm text-gray-600">
                Expires: {session.expiresAt ? new Date(session.expiresAt).toLocaleDateString() : 'Loading...'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              GA4 Analytics Data
            </CardTitle>
            <CardDescription>
              Real-time analytics from your GA4 account
            </CardDescription>
          </CardHeader>
          <CardContent>
            {dataLoading ? (
              <div className="flex items-center justify-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-sm text-gray-600">Loading data...</span>
              </div>
            ) : ga4Data ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-600">{ga4Data.summary.totalSessions}</p>
                    <p className="text-xs text-gray-500">Sessions (7 days)</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">{ga4Data.summary.totalUsers}</p>
                    <p className="text-xs text-gray-500">Users (7 days)</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-600">{ga4Data.summary.totalPageViews}</p>
                    <p className="text-xs text-gray-500">Page Views (7 days)</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-orange-600">{Math.round(ga4Data.summary.avgSessionDuration)}s</p>
                    <p className="text-xs text-gray-500">Avg Session Duration</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <button 
                  onClick={fetchGA4Data}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                >
                  Load Analytics Data
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              Next Steps
            </CardTitle>
            <CardDescription>
              What you can do now
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm text-gray-600">✓ Google Analytics connected</p>
              <p className="text-sm text-gray-600">✓ User authenticated</p>
              <p className="text-sm text-gray-600">• Create LLM Traffic report</p>
              <p className="text-sm text-gray-600">• View analytics dashboard</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Get started with your analytics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button 
              className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
              onClick={() => alert('LLM Traffic Report creation coming soon!')}
            >
              <div className="text-center">
                <div className="text-2xl mb-2">📊</div>
                <h3 className="font-medium">Create LLM Traffic Report</h3>
                <p className="text-sm text-gray-500">Analyze AI-driven traffic patterns</p>
              </div>
            </button>
            
            <button 
              className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors"
              onClick={() => alert('Analytics dashboard coming soon!')}
            >
              <div className="text-center">
                <div className="text-2xl mb-2">📈</div>
                <h3 className="font-medium">View Analytics</h3>
                <p className="text-sm text-gray-500">Explore your traffic data</p>
              </div>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
