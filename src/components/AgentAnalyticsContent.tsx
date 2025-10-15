'use client'

import { useState, useEffect } from 'react'
import { TopNav } from './layout/TopNav'
import { AgentAnalyticsTab } from './tabs/agent-analytics'
import { PagesTab } from './tabs/pages'
import { useFilters } from '@/contexts/FilterContext'

interface AgentAnalyticsContentProps {
  initialTab?: string
}

export function AgentAnalyticsContent({ initialTab }: AgentAnalyticsContentProps) {
  const [activeTab, setActiveTab] = useState(initialTab || 'platform')
  const [realLLMData, setRealLLMData] = useState<any>(null)
  const [isConnected, setIsConnected] = useState<boolean | null>(null)
  const [connectionLoading, setConnectionLoading] = useState(true)
  const { selectedTopics, selectedPersonas, selectedPlatforms } = useFilters()

  // Mock date range - in real app this would come from date picker
  const range = {
    from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
    to: new Date() // now
  }

  // Check connection status on mount
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await fetch('/api/auth/session')
        const data = await response.json()
        setIsConnected(data.authenticated && data.gaConnection?.isActive)
      } catch (error) {
        console.error('Error checking connection:', error)
        setIsConnected(false)
      } finally {
        setConnectionLoading(false)
      }
    }
    
    checkConnection()
  }, [])

  // Fetch real LLM data when component mounts or tab changes
  useEffect(() => {
    if (activeTab === 'pages' && isConnected) {
      // TODO: Replace with actual API call
      // fetchLLMData().then(setRealLLMData)
      
      // Mock data for now
      setRealLLMData({
        data: {
          pages: [
            {
              url: '/pricing',
              title: 'Pricing Plans',
              pagePath: '/pricing',
              sessions: 1247,
              sqs: 87.3,
              contentGroup: 'pricing',
              conversionRate: 0.156,
              bounce: 0.42,
              pageType: 'landing',
              timeOnPage: 145,
              llmJourney: 'entry',
              provider: 'ChatGPT'
            },
            {
              url: '/docs/getting-started',
              title: 'Getting Started Guide',
              pagePath: '/docs/getting-started',
              sessions: 892,
              sqs: 92.1,
              contentGroup: 'docs',
              conversionRate: 0.089,
              bounce: 0.23,
              pageType: 'content',
              timeOnPage: 267,
              llmJourney: 'middle',
              provider: 'Claude'
            },
            {
              url: '/blog/ai-trends-2024',
              title: 'AI Trends in 2024',
              pagePath: '/blog/ai-trends-2024',
              sessions: 634,
              sqs: 78.5,
              contentGroup: 'blog',
              conversionRate: 0.034,
              bounce: 0.67,
              pageType: 'content',
              timeOnPage: 89,
              llmJourney: 'exit',
              provider: 'Gemini'
            }
          ]
        }
      })
    }
  }, [activeTab, isConnected])

  const renderTabContent = () => {
    const filterContext = {
      selectedTopics,
      selectedPersonas,
      selectedPlatforms
    }

    switch (activeTab) {
      case 'platform':
        return <AgentAnalyticsTab filterContext={filterContext} />
      
      case 'pages':
        return <PagesTab range={range} realLLMData={realLLMData} />
      
      case 'journey':
        // TODO: Create Journey component
        return (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Journey Tab
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Coming soon...
              </p>
            </div>
          </div>
        )
      
      case 'geo-device':
        // TODO: Create Geo & Device component
        return (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Geo & Device Tab
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Coming soon...
              </p>
            </div>
          </div>
        )
      
      default:
        return <AgentAnalyticsTab filterContext={filterContext} />
    }
  }

  // Show loading spinner while checking connection
  if (connectionLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-neutral-950">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Checking connection status...</p>
        </div>
      </div>
    )
  }

  // Show setup card if not connected
  if (!isConnected) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-neutral-950">
        <div className="max-w-md mx-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center">
            <div className="mb-4">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Connect Your GA4 Account
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Connect your Google Analytics 4 account to start tracking LLM traffic and get detailed insights.
              </p>
              <a
                href="/api/auth/google?returnUrl=/agent-analytics"
                className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Connect with Google
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Show full dashboard if connected
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Top Navigation */}
      <TopNav activeTab={activeTab} onTabChange={setActiveTab} isAgentAnalytics={true} />

      {/* Content Area */}
      <main className="flex-1 overflow-auto bg-gray-50 dark:bg-neutral-950">
        <div className="px-2 py-4">
          {renderTabContent()}
        </div>
      </main>
    </div>
  )
}
