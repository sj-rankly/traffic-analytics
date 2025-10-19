'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopNav } from '@/components/layout/TopNav'
import { PagesTab } from '@/components/tabs/pages'
import { PlatformsTab } from '@/components/tabs/platforms'
import { GeoTab } from '@/components/tabs/geo'
import { DeviceTab } from '@/components/tabs/devices'
import { JourneyTab } from '@/components/tabs/journey/JourneyTab'
import { LoginPage } from '@/components/auth/LoginPage'
import { SettingsModal } from '@/components/modals/SettingsModal'
import { useFilters } from '@/contexts/FilterContext'
import { toast } from 'sonner'

export default function AgentAnalyticsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isConnected, setIsConnected] = useState<boolean>(false) // Start as false to show welcome card
  const [activeTab, setActiveTab] = useState('platform')
  const [realLLMData, setRealLLMData] = useState<any>(null)
  const [realPagesData, setRealPagesData] = useState<any>(null)
  const [realGeoData, setRealGeoData] = useState<any>(null)
  const [realDeviceData, setRealDeviceData] = useState<any>(null)
  const [connectionLoading, setConnectionLoading] = useState(false) // Start as false
  const [isSyncing, setIsSyncing] = useState(false)
  const [settingsModalOpen, setSettingsModalOpen] = useState(false)
  const [selectedDateRange, setSelectedDateRange] = useState('7 days')
  const [authError, setAuthError] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [lastManualSync, setLastManualSync] = useState<string | null>(null)
  const [showPropertySelection, setShowPropertySelection] = useState(false)
  const [propertySelectionInProgress, setPropertySelectionInProgress] = useState(false)
  const { selectedTopics, selectedPersonas, selectedPlatforms } = useFilters()

  // Set active tab from URL params on mount (but don't auto-connect)
  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam && ['platform', 'pages', 'journey', 'geo-device'].includes(tabParam)) {
      setActiveTab(tabParam)
    }
    
    // Check if OAuth was just completed
    const oauthComplete = searchParams.get('oauth_complete')
    if (oauthComplete === 'true') {
      setShowPropertySelection(true)
      // Remove the oauth_complete parameter from URL
      const newUrl = new URL(window.location.href)
      newUrl.searchParams.delete('oauth_complete')
      window.history.replaceState({}, '', newUrl.toString())
    }
  }, [searchParams])

  // Check connection status and show property selection if needed
  useEffect(() => {
    const checkConnectionStatus = async () => {
      // Don't run session check if property selection is in progress
      if (propertySelectionInProgress) {
        console.log('🔄 Property selection in progress, skipping session check')
        return
      }
      
      try {
        const response = await fetch('/api/auth/session', {
          credentials: 'include'
        })
        
        if (response.ok) {
          const data = await response.json()
          console.log('🔍 Connection status:', data)
          
          if (data.authenticated && data.user?.id) {
            // User is authenticated - set connected to true
            setIsConnected(true)
            
            // If user has a property selected, they should see the dashboard
            if (data.ga4Property && data.ga4Property.propertyId) {
              console.log('✅ User authenticated with property, showing dashboard')
            } else {
              // If user is authenticated but doesn't have a property selected, show property selection
              console.log('🔍 User authenticated but no property selected, showing property selection')
              setShowPropertySelection(true)
            }
          } else {
            // User is not authenticated or session is invalid
            console.log('❌ User not authenticated or session invalid, showing login page')
            setIsConnected(false)
            setAuthError(false) // Clear any previous auth errors
          }
        } else {
          // Session check failed - user is not authenticated
          console.log('❌ Session check failed (not authenticated), showing login page')
          setIsConnected(false)
          setAuthError(false) // Clear any previous auth errors
        }
      } catch (error) {
        console.error('Error checking connection status:', error)
        setIsConnected(false)
      }
    }
    
    checkConnectionStatus()
  }, [propertySelectionInProgress])

  // Fetch real GA4 data when component mounts or tab/date range changes
  useEffect(() => {
    console.log('useEffect triggered:', { activeTab, isConnected, selectedDateRange })
    if ((activeTab === 'pages' || activeTab === 'platform' || activeTab === 'geo-device') && isConnected) {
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
      let platformSplitData
      try {
        const platformSplitResponse = await fetch(`/api/ga4/platform-split?dateRange=${currentDateRange}`, {
          credentials: 'include'
        })
        console.log('📊 Platform split response status:', platformSplitResponse.status)
        
        if (!platformSplitResponse.ok) {
          const errorText = await platformSplitResponse.text()
          console.error('❌ Platform split API error:', {
            status: platformSplitResponse.status,
            statusText: platformSplitResponse.statusText,
            error: errorText
          })
          throw new Error(`Platform split API failed: ${platformSplitResponse.status}`)
        }
        
        platformSplitData = await platformSplitResponse.json()
        console.log('📊 Platform split data:', platformSplitData)
        console.log('📊 Platform split data.data structure:', platformSplitData.data)
        console.log('📊 Platform split data.data keys:', Object.keys(platformSplitData.data || {}))
      } catch (error) {
        console.error('❌ Platform split fetch error:', error)
        setRealLLMData(null)
        setAuthError(true)
        return
      }
      
      // Fetch LLM platforms data with date range
      console.log('🤖 Fetching LLM platforms data...')
      let llmPlatformsData
      try {
        const llmPlatformsResponse = await fetch(`/api/ga4/llm-platforms?dateRange=${currentDateRange}`, {
          credentials: 'include'
        })
        console.log('🤖 LLM platforms response status:', llmPlatformsResponse.status)
        
        if (!llmPlatformsResponse.ok) {
          const errorText = await llmPlatformsResponse.text()
          console.error('❌ LLM platforms API error:', {
            status: llmPlatformsResponse.status,
            statusText: llmPlatformsResponse.statusText,
            error: errorText
          })
          throw new Error(`LLM platforms API failed: ${llmPlatformsResponse.status}`)
        }
        
        llmPlatformsData = await llmPlatformsResponse.json()
        console.log('🤖 LLM platforms data:', llmPlatformsData)
      } catch (error) {
        console.error('❌ LLM platforms fetch error:', error)
        setRealLLMData(null)
        setAuthError(true)
        return
      }
      
      // Fetch pages data with date range
      console.log('📄 Fetching pages data...')
      let pagesData
      try {
        const pagesResponse = await fetch(`/api/ga4/pages?dateRange=${currentDateRange}`, {
          credentials: 'include'
        })
        console.log('📄 Pages response status:', pagesResponse.status)
        
        if (!pagesResponse.ok) {
          const errorText = await pagesResponse.text()
          console.error('❌ Pages API error:', {
            status: pagesResponse.status,
            statusText: pagesResponse.statusText,
            error: errorText
          })
          throw new Error(`Pages API failed: ${pagesResponse.status}`)
        }
        
        pagesData = await pagesResponse.json()
        console.log('📄 Pages data:', pagesData)
      } catch (error) {
        console.error('❌ Pages fetch error:', error)
        // Don't fail the entire flow for pages data
        pagesData = { success: false, data: { pages: [] } }
      }

      // Fetch geo data with date range (only if on geo-device tab)
      console.log('🌍 Fetching geo data...')
      let geoData
      try {
        const geoResponse = await fetch(`/api/ga4/geo?dateRange=${currentDateRange}`, {
          credentials: 'include'
        })
        console.log('🌍 Geo response status:', geoResponse.status)
        
        if (geoResponse.ok) {
          geoData = await geoResponse.json()
          console.log('🌍 Geo data:', geoData)
        } else {
          geoData = { success: false, data: { countries: [] } }
        }
      } catch (error) {
        console.error('❌ Geo fetch error:', error)
        geoData = { success: false, data: { countries: [] } }
      }

      // Fetch device data with date range (only if on geo-device tab)
      console.log('📱 Fetching device data...')
      let deviceData
      try {
        const deviceResponse = await fetch(`/api/ga4/devices?dateRange=${currentDateRange}`, {
          credentials: 'include'
        })
        console.log('📱 Device response status:', deviceResponse.status)
        
        if (deviceResponse.ok) {
          deviceData = await deviceResponse.json()
          console.log('📱 Device data:', deviceData)
        } else {
          deviceData = { success: false, data: { deviceBreakdown: [] } }
        }
      } catch (error) {
        console.error('❌ Device fetch error:', error)
        deviceData = { success: false, data: { deviceBreakdown: [] } }
      }
      
      console.log('✅ GA4 API responses summary:', {
        platformSplitSuccess: platformSplitData.success,
        llmPlatformsSuccess: llmPlatformsData.success,
        pagesSuccess: pagesData.success,
        geoSuccess: geoData?.success,
        deviceSuccess: deviceData?.success,
        platformSplitData: platformSplitData.data,
        llmPlatformsData: llmPlatformsData.data,
        pagesData: pagesData.data,
        geoData: geoData?.data,
        deviceData: deviceData?.data,
        dateRange: currentDateRange
      })
      
      console.log('🔍 Raw API responses:', {
        platformSplitResponse: platformSplitData,
        llmPlatformsResponse: llmPlatformsData
      })
      
      // Check if APIs returned errors
      if (!platformSplitData.success || !llmPlatformsData.success) {
        console.error('❌ API errors detected:', {
          platformSplitError: platformSplitData.error,
          llmPlatformsError: llmPlatformsData.error
        })
        
        // Set authentication error state - user needs to reconnect
        setRealLLMData(null)
        setAuthError(true)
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
          
          // Performance data (for Traffic Performance section)
          performanceData: platformSplitData.data?.performanceData || [],
          
          // LLM platforms data (for Platforms Split section)
          platforms: llmPlatformsData.data?.platforms || [],
          llmSummary: llmPlatformsData.data?.summary || {},
          llmPerformanceData: llmPlatformsData.data?.performanceData || [],
          
          // Pages data
          ...pagesData
        }
      }
      
      console.log('🔍 Combined data structure:', combinedData)
      console.log('🔍 Platform split data check:', {
        hasPlatformSplit: !!combinedData.data.platformSplit,
        platformSplitLength: combinedData.data.platformSplit.length,
        hasRankings: !!combinedData.data.rankings,
        rankingsLength: combinedData.data.rankings.length,
        hasPerformanceData: !!combinedData.data.performanceData,
        performanceDataLength: combinedData.data.performanceData.length,
        totalSessions: combinedData.data.totalSessions
      })
      
      console.log('🎯 Final combined data:', combinedData)
      console.log('📊 Platform Split:', combinedData.data.platformSplit)
      console.log('📊 Rankings:', combinedData.data.rankings)
      console.log('🤖 LLM Platforms:', combinedData.data.platforms)
      
      setRealLLMData(combinedData)
      
      // Set pages data separately
      if (pagesData.success && pagesData.data) {
        setRealPagesData(pagesData)
      }
      
      // Set geo and device data
      if (geoData?.success && geoData.data) {
        setRealGeoData(geoData)
      }
      if (deviceData?.success && deviceData.data) {
        setRealDeviceData(deviceData)
      }
      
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
      
      // Update last manual sync time
      const syncTime = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      setLastManualSync(syncTime)
      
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

  const handleDisconnect = async () => {
    try {
      console.log('🔌 Disconnecting...')
      
      // Call disconnect API
      const response = await fetch('/api/auth/disconnect', {
        method: 'POST',
        credentials: 'include'
      })
      
      if (response.ok) {
        console.log('✅ Disconnected successfully')
        setIsConnected(false)
        setRealLLMData(null)
        setRealPagesData(null)
        setRealGeoData(null)
        setRealDeviceData(null)
        toast.success('Disconnected successfully')
        
        // Force page reload to clear all state and show login page
        window.location.href = '/agent-analytics'
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('❌ Disconnect failed:', response.status, errorData)
        const errorMessage = errorData.details || errorData.error || 'Failed to disconnect'
        toast.error(`Disconnect failed: ${errorMessage}`)
      }
    } catch (error) {
      console.error('❌ Disconnect error:', error)
      toast.error('Failed to disconnect')
    }
  }


  const handleConnectionComplete = async () => {
    console.log('🔄 handleConnectionComplete called')
    setConnectionLoading(true)
    try {
      // Check if user is actually connected after OAuth flow
      const response = await fetch('/api/auth/check-connection', {
        credentials: 'include'
      })
      
      if (response.ok) {
        const data = await response.json()
        const connected = data.authenticated && data.hasProperty
        
        if (connected) {
          console.log('✅ Connection verified after OAuth flow')
          setIsConnected(true)
          setAuthError(false)
          // Fetch data immediately after connection
          await fetchRealGA4Data()
        } else {
          console.log('❌ Connection failed after OAuth flow')
          setIsConnected(false)
          setAuthError(true)
        }
      } else {
        console.log('❌ Connection check failed after OAuth flow')
        setIsConnected(false)
        setAuthError(true)
      }
    } catch (error) {
      console.error('❌ Error verifying connection:', error)
      setIsConnected(false)
      setAuthError(true)
    } finally {
      setConnectionLoading(false)
    }
  }

  const handlePropertySelected = async (property: any) => {
    console.log('✅ Property selected:', property)
    
    try {
      // Set flag to prevent session check from interfering
      setPropertySelectionInProgress(true)
      
      // Update state in the correct order
      setShowPropertySelection(false)
      setIsConnected(true)
      
      console.log('🔄 State updated - should show dashboard now')
      
      // Fetch data after property is selected
      await fetchRealGA4Data()
      
      console.log('✅ Property selection complete, dashboard should be visible')
      
      // Clear the flag after a delay to allow session check to work normally
      setTimeout(() => {
        setPropertySelectionInProgress(false)
        console.log('🔄 Final state check:', { isConnected, showPropertySelection })
      }, 1000)
      
    } catch (error) {
      console.error('❌ Error in property selection:', error)
      // Reset state on error
      setShowPropertySelection(true)
      setIsConnected(false)
      setPropertySelectionInProgress(false)
    }
  }

  const handleCancelPropertySelection = () => {
    setShowPropertySelection(false)
    // Optionally redirect to login or handle cancellation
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
        return <PlatformsTab range={{from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), to: new Date()}} realLLMData={realLLMData} realPlatformData={realLLMData} dateRange={selectedDateRange} isLoading={isLoadingData} />
      
      case 'pages':
        console.log('📄 [PagesTab] Passing pages data:', {
          hasRealPagesData: !!realPagesData,
          pagesDataStructure: realPagesData ? Object.keys(realPagesData) : null,
          pagesData: realPagesData?.data ? Object.keys(realPagesData.data) : null,
          hasPages: realPagesData?.data?.pages ? realPagesData.data.pages.length : 0
        })
        return <PagesTab range={{from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), to: new Date()}} realPagesData={realPagesData} dateRange={selectedDateRange} isLoading={isLoadingData} />
      
      case 'journey':
        return (
          <JourneyTab
            range={{ from: new Date(), to: new Date() }}
            realJourneyData={realPagesData}
            dateRange={selectedDateRange}
            isLoading={isLoadingData}
          />
        )
      
      case 'geo-device':
        return (
          <div className="space-y-6">
            <GeoTab
              range={{ from: new Date(), to: new Date() }}
              realGeoData={realGeoData}
              dateRange={selectedDateRange}
              isLoading={isLoadingData}
            />
            <DeviceTab
              range={{ from: new Date(), to: new Date() }}
              realDeviceData={realDeviceData}
              dateRange={selectedDateRange}
              isLoading={isLoadingData}
            />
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

  // Debug logging
  console.log('🔍 Page render state:', { isConnected, authError, showPropertySelection })

  // Render content based on connection state
  return (
    <>
      {/* Show Welcome/Login if not connected OR if showing property selection */}
      {(!isConnected || authError || showPropertySelection) ? (
        <div className="flex h-screen bg-background">
          {/* Sidebar */}
          <div className="flex-shrink-0">
            <Sidebar />
          </div>

          {/* Main Content - Login Page */}
          <div className="flex-1 flex items-center justify-center">
            <LoginPage 
              onConnectionComplete={handleConnectionComplete}
              showPropertySelection={showPropertySelection}
              onPropertySelected={handlePropertySelected}
              onCancelPropertySelection={handleCancelPropertySelection}
            />
          </div>
        </div>
      ) : (
        // Show full dashboard if connected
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
            lastSyncTime={lastManualSync || undefined}
          />
        </div>
      )}

    </>
  )
}
