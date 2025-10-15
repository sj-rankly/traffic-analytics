'use client'

import { useState, useEffect } from 'react'
import { Sidebar } from './layout/Sidebar'
import { TopNav } from './layout/TopNav'
import { PagesTab } from './tabs/pages'
import { useFilters } from '@/contexts/FilterContext'

interface DashboardProps {
  initialTab?: string
}

export function Dashboard({ initialTab }: DashboardProps) {
  const [activeTab, setActiveTab] = useState(initialTab || 'visibility')
  const [realLLMData, setRealLLMData] = useState<any>(null)
  const { selectedTopics, selectedPersonas, selectedPlatforms } = useFilters()

  // Mock date range - in real app this would come from date picker
  const range = {
    from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
    to: new Date() // now
  }

  // Fetch real LLM data when component mounts or tab changes
  useEffect(() => {
    if (activeTab === 'pages') {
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
  }, [activeTab])

  const renderTabContent = () => {
    const filterContext = {
      selectedTopics,
      selectedPersonas,
      selectedPlatforms
    }

    switch (activeTab) {
      case 'visibility':
      case 'agent-analytics':
        return (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Visibility Tab
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Coming soon...
              </p>
            </div>
          </div>
        )
      
      case 'pages':
        return <PagesTab range={range} realLLMData={realLLMData} />
      
      default:
        return (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Dashboard
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Coming soon...
              </p>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className="flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navigation */}
        <TopNav activeTab={activeTab} onTabChange={setActiveTab} />

        {/* Content Area */}
        <main className="flex-1 overflow-auto bg-gray-50 dark:bg-neutral-950">
          <div className="px-2 py-4">
            {renderTabContent()}
          </div>
        </main>
      </div>
    </div>
  )
}
