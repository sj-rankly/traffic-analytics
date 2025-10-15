'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopNav } from '@/components/layout/TopNav'
import { PagesTab } from '@/components/tabs/pages'
import { PlatformsTab } from '@/components/tabs/platforms'
import { WelcomeCard } from '@/components/auth/WelcomeCard'
import { SettingsModal } from '@/components/modals/SettingsModal'
import { useFilters } from '@/contexts/FilterContext'
import { toast } from 'sonner'

export default function AgentAnalyticsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isConnected, setIsConnected] = useState<boolean>(false) // Start as false to show welcome card
  const [activeTab, setActiveTab] = useState('platform')
  const [realLLMData, setRealLLMData] = useState<any>(null)
  const [connectionLoading, setConnectionLoading] = useState(false) // Start as false
  const [isSyncing, setIsSyncing] = useState(false)
  const [settingsModalOpen, setSettingsModalOpen] = useState(false)
  const [selectedDateRange, setSelectedDateRange] = useState('30 days')
  const [authError, setAuthError] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(false)
  const { selectedTopics, selectedPersonas, selectedPlatforms } = useFilters()

  // Check connection status on mount
  useEffect(() => {
    const checkConnection = async () => {
      console.log('🔄 checkConnection initiated...')
      try {
        const response = await fetch('/api/auth/check-connection', {
          credentials: 'include'
        })
        
        console.log('🔍 Connection check API response status:', response.status)
        
        if (response.ok) {
          const data = await response.json()
          console.log('🔍 Connection check API response data:', data)
          
          const connected = data.authenticated && data.hasProperty
          console.log('🔍 Connection status derived:', { 
            authenticated: data.authenticated, 
            hasProperty: data.hasProperty,
            email: data.email,
            connected 
          })
          
          console.log('🔍 Setting isConnected to:', connected)
          setIsConnected(connected)
          
          // Set active tab from URL params
          const tabParam = searchParams.get('tab')
          if (tabParam && ['platform', 'pages', 'journey', 'geo-device'].includes(tabParam)) {
            setActiveTab(tabParam)
          }
          
          // If connected and on root agent-analytics, redirect to platforms
          if (connected && window.location.pathname === '/agent-analytics' && !tabParam) {
            console.log('✅ Connected, redirecting to /agent-analytics/platforms')
            router.push('/agent-analytics/platforms')
          } else if (!connected) {
            console.log('❌ Not connected, staying on welcome screen')
          }
        } else {
          console.log('❌ Connection check failed, showing welcome card')
          setIsConnected(false)
        }
      } catch (error) {
        console.error('❌ Error checking connection:', error)
        setIsConnected(false)
      } finally {
        setConnectionLoading(false)
        console.log('✅ checkConnection finished')
      }
    }
    
    checkConnection()
  }, [router, searchParams])

  // Fetch real GA4 data when component mounts or tab/date range changes
  useEffect(() => {
    console.log('useEffect triggered:', { activeTab, isConnected, selectedDateRange })
    if ((activeTab === 'pages' || activeTab === 'platform') && isConnected) {
      console.log('Calling fetchRealGA4Data with date range:', selectedDateRange)
      fetchRealGA4Data(selectedDateRange)
    } else {
      console.log('Not calling fetchRealGA4Data:', { activeTab, isConnected })
    }
  }, [activeTab, isConnected, selectedDateRange])


  const fetchRealGA4Data = async (dateRange?: string) => {
    setIsLoadingData(true)
    try {
      const currentDateRange = dateRange || selectedDateRange
      console.log('🔍 Fetching real GA4 data...', { dateRange: currentDateRange })
      
      // Fetch platform split data with date range
      console.log('📊 Fetching platform split data...')
      const platformSplitResponse = await fetch(`/api/ga4/platform-split?dateRange=${currentDateRange}`, {
        credentials: 'include'
      })
      console.log('📊 Platform split response status:', platformSplitResponse.status)
      const platformSplitData = await platformSplitResponse.json()
      console.log('📊 Platform split data:', platformSplitData)
      
      // Fetch LLM platforms data with date range
      console.log('🤖 Fetching LLM platforms data...')
      const llmPlatformsResponse = await fetch(`/api/ga4/llm-platforms?dateRange=${currentDateRange}`, {
        credentials: 'include'
      })
      console.log('🤖 LLM platforms response status:', llmPlatformsResponse.status)
      const llmPlatformsData = await llmPlatformsResponse.json()
      console.log('🤖 LLM platforms data:', llmPlatformsData)
      
      // TODO: Implement pages API to fetch real page data
      const pagesData = {
        pages: []
      }
      
      console.log('✅ GA4 API responses summary:', {
        platformSplitSuccess: platformSplitData.success,
        llmPlatformsSuccess: llmPlatformsData.success,
        platformSplitData: platformSplitData.data,
        llmPlatformsData: llmPlatformsData.data,
        dateRange: currentDateRange
      })
      
      // Check if APIs returned errors - but don't show error messages, just try to connect
      if (platformSplitResponse.status !== 200 || llmPlatformsResponse.status !== 200) {
        console.error('❌ API errors detected:', {
          platformSplitStatus: platformSplitResponse.status,
          platformSplitError: platformSplitData.error,
          llmPlatformsStatus: llmPlatformsResponse.status,
          llmPlatformsError: llmPlatformsData.error
        })
        
        // Set authentication error state - user needs to reconnect
        setRealLLMData(null)
        setAuthError(true)
        // Don't show toast error - let user connect directly
        return
      }

      // Combine all data from transformed APIs
      const combinedData = {
        data: {
          // Platform split data (for Traffic Split section)
          platformSplit: platformSplitData.data?.platformSplit || [],
          rankings: platformSplitData.data?.rankings || [],
          totalSessions: platformSplitData.data?.totalSessions || 0,
          summary: platformSplitData.data?.summary || {},
          
          // LLM platforms data (for Platforms Split section)
          platforms: llmPlatformsData.data?.platforms || [],
          llmSummary: llmPlatformsData.data?.summary || {},
          
          // Pages data
          ...pagesData
        }
      }
      
      console.log('🎯 Final combined data:', combinedData)
      console.log('📊 Platform Split:', combinedData.data.platformSplit)
      console.log('📊 Rankings:', combinedData.data.rankings)
      console.log('🤖 LLM Platforms:', combinedData.data.platforms)
      
      setRealLLMData(combinedData)
      setAuthError(false) // Clear auth error on successful data fetch
    } catch (error) {
      console.error('❌ Error fetching real GA4 data:', error)
      // No fallback data - show error state
      setRealLLMData(null)
    } finally {
      setIsLoadingData(false)
    }
  }

  const handleSyncNow = async () => {
    setIsSyncing(true)
    try {
      // Sync using the currently selected date range
      await fetchRealGA4Data(selectedDateRange)
      toast.success('Data synced successfully!')
    } catch (error) {
      console.error('Sync failed:', error)
      toast.error('Failed to sync data.')
    } finally {
      setIsSyncing(false)
    }
  }

  const handleSettings = () => {
    setSettingsModalOpen(true)
  }

  const handleDisconnect = () => {
    setIsConnected(false)
    setSettingsModalOpen(false)
    setAuthError(false)
    // Clear any cached data
    setRealLLMData(null)
  }

  const handleConnectionComplete = () => {
    console.log('🔄 handleConnectionComplete called')
    console.log('🔍 Setting isConnected to true')
    setIsConnected(true)
    setAuthError(false) // Clear any previous auth errors
    console.log('🔄 Fetching data immediately after connection')
    // Fetch data immediately after connection
    fetchRealGA4Data()
  }

  const handleDateRangeChange = (range: string) => {
    setSelectedDateRange(range)
    // Data will be fetched automatically by useEffect when selectedDateRange changes
  }

  const renderTabContent = () => {
    const filterContext = {
      selectedTopics,
      selectedPersonas,
      selectedPlatforms
    }

    switch (activeTab) {
      case 'platform':
        return <PlatformsTab range={{from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), to: new Date()}} realLLMData={realLLMData} dateRange={selectedDateRange} isLoading={isLoadingData} />
      
      case 'pages':
        return <PagesTab range={{from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), to: new Date()}} realLLMData={realLLMData} />
      
      case 'journey':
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
        return (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Platform Tab
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Coming soon...
              </p>
            </div>
          </div>
        )
    }
  }

  // Show loading spinner while checking connection - but with a timeout
  if (connectionLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-neutral-950">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Checking connection status...</p>
          <p className="text-xs text-gray-500 mt-2">If this takes too long, please refresh the page</p>
        </div>
      </div>
    )
  }

  // Show Welcome card if not connected OR if authentication has expired (WITH SIDEBAR)
  if (!isConnected || authError) {
    return (
      <div className="flex h-screen bg-background">
        {/* Sidebar */}
        <div className="flex-shrink-0">
          <Sidebar />
        </div>

        {/* Main Content - Welcome Card */}
        <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-neutral-950">
          <WelcomeCard onConnectionComplete={handleConnectionComplete} />
        </div>
      </div>
    )
  }

  // Show full dashboard if connected (WITH SIDEBAR)
  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className="flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
                {/* Top Navigation */}
                <TopNav 
                  activeTab={activeTab} 
                  onTabChange={setActiveTab} 
                  isAgentAnalytics={true}
                  onSyncNow={handleSyncNow}
                  onSettings={handleSettings}
                  isSyncing={isSyncing}
                  lastSyncTime={new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  selectedDateRange={selectedDateRange}
                  onDateRangeChange={handleDateRangeChange}
                />

        {/* Content Area */}
        <main className="flex-1 overflow-auto bg-gray-50 dark:bg-neutral-950">
          <div className="px-2 py-4">
            {renderTabContent()}
          </div>
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        onDisconnect={handleDisconnect}
      />
    </div>
  )
}
