import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { LLMGrowthChart } from "@/components/charts/LLMGrowthChart"

interface LoginFormProps extends React.ComponentProps<"div"> {
  onConnectionComplete?: () => void
  showPropertySelection?: boolean
  onPropertySelected?: (property: any) => void
  onCancelPropertySelection?: () => void
}

export function LoginForm({
  className,
  onConnectionComplete,
  showPropertySelection = false,
  onPropertySelected,
  onCancelPropertySelection,
  ...props
}: LoginFormProps) {
  const router = useRouter()
  const [isConnecting, setIsConnecting] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [properties, setProperties] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedProperty, setSelectedProperty] = useState<string>('')

  // Debug logging
  console.log('🔍 LoginForm render:', { showPropertySelection, loading, properties: properties.length })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleConnectGA4 = async () => {
    setIsConnecting(true)
    
    try {
      // Redirect to Google OAuth
      window.location.href = '/api/auth/google?returnUrl=/agent-analytics'
    } catch (error) {
      console.error('Error initiating OAuth:', error)
      toast.error('Failed to connect with Google Analytics')
      setIsConnecting(false)
    }
  }

  const handleRestoreSession = async () => {
    console.log('🔄 Restore button clicked...')
    try {
      const response = await fetch('/api/auth/restore-session', { method: 'POST' })
      console.log('🔍 Restore response status:', response.status)
      
      if (response.ok) {
        const result = await response.json()
        console.log('✅ Restore successful:', result)
        
        // Create session data manually
        const sessionData = {
          userId: result.user.id,
          email: result.user.email,
          name: result.user.name,
          picture: '',
          gaConnectionId: 'restored',
          accessToken: 'restored-token',
          propertyId: result.ga4Property.propertyId,
          accountId: result.ga4Property.accountId,
          accountName: result.ga4Property.accountName,
          propertyName: result.ga4Property.propertyName,
          expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
        }
        
        const sessionToken = btoa(JSON.stringify(sessionData))
        document.cookie = `session_token=${sessionToken}; path=/; max-age=${7 * 24 * 60 * 60}; secure=false; samesite=lax`
        
        console.log('✅ Session cookie set manually')
        toast.success('Session restored successfully!')
        console.log('🔄 Calling onConnectionComplete...')
        onConnectionComplete?.()
        console.log('✅ onConnectionComplete called')
      } else {
        const error = await response.json()
        console.error('❌ Restore failed:', error)
        toast.error('Failed to restore session')
      }
    } catch (error) {
      console.error('❌ Error restoring session:', error)
      toast.error('Error restoring session')
    }
  }

  const handleRefreshToken = async () => {
    console.log('🔄 Refresh token button clicked...')
    try {
      const response = await fetch('/api/auth/refresh-token', { method: 'POST' })
      console.log('🔍 Refresh response status:', response.status)
      
      if (response.ok) {
        const result = await response.json()
        console.log('✅ Token refresh successful:', result)
        toast.success('Access token refreshed successfully!')
      } else {
        const error = await response.json()
        console.error('❌ Token refresh failed:', error)
        toast.error('Failed to refresh access token')
      }
    } catch (error) {
      console.error('❌ Error refreshing token:', error)
      toast.error('Error refreshing access token')
    }
  }

  // Property selection logic
  const fetchProperties = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/ga4/properties', {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch properties')
      }
      
      const data = await response.json()
      setProperties(data.properties || [])
      
      if (data.properties && data.properties.length > 0) {
        setSelectedProperty(data.properties[0].propertyId)
      }
    } catch (error) {
      console.error('Error fetching properties:', error)
      toast.error('Failed to load Google Analytics properties')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectProperty = async () => {
    if (!selectedProperty) {
      toast.error('Please select a property')
      return
    }

    const property = properties.find(p => p.propertyId === selectedProperty)
    if (!property) {
      toast.error('Selected property not found')
      return
    }

    try {
      // Save property selection to session
      const response = await fetch('/api/auth/select-property', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          propertyId: property.propertyId,
          accountId: property.accountId,
          propertyName: property.propertyName,
          accountName: property.accountName
        })
      })

      if (!response.ok) {
        throw new Error('Failed to save property selection')
      }

      toast.success('Property selected successfully!')
      onPropertySelected?.(property)
    } catch (error) {
      console.error('Error selecting property:', error)
      toast.error('Failed to select property')
    }
  }

  // Fetch properties when property selection is shown
  React.useEffect(() => {
    if (showPropertySelection) {
      fetchProperties()
    }
  }, [showPropertySelection])

  return (
    <div className="w-full flex items-center justify-center p-8">
      <div className="w-full max-w-4xl"> {/* ✅ 896px wide at desktop */}
        <div className="bg-card rounded-2xl shadow-2xl overflow-hidden border border-border/20">
          {/* ✅ Split evenly: 448px + 448px */}
          <div className="grid grid-cols-1 md:grid-cols-2 h-[500px]"> 

            {/* LEFT SECTION */}
            <div className="flex flex-col justify-between p-12 bg-[#FFFFFF] dark:bg-[#1B1C1E]">
              {showPropertySelection ? (
                // Property Selection Content
                <>
                  {/* Top Cluster (Fixed) */}
                  <div className="flex flex-col items-center text-center">
                    <div className="flex items-center space-x-3 mb-4">
                      <img
                        src="https://www.gstatic.com/analytics-suite/header/suite/v2/ic_analytics.svg"
                        alt="Google Analytics"
                        className="w-8 h-8"
                        onError={(e) => {
                          // Fallback to Google Analytics logo if the main one fails
                          e.currentTarget.src = "https://www.google.com/analytics/static/images/analytics-logo.svg"
                        }}
                      />
                      <h1 className="text-[20px] font-medium leading-[1.4] text-foreground tracking-[-0.01em]">
                        Select Analytics Property
                      </h1>
                    </div>
                  </div>

                  {/* Middle Cluster (Property Selection) */}
                  <div className="flex flex-col items-center justify-center flex-1">
                    <div className="w-full max-w-sm flex flex-col space-y-6">
                      <p className="text-[15px] font-normal leading-[1.6] text-muted-foreground text-center">
                        Choose which Google Analytics property you'd like to connect to your dashboard.
                      </p>
                      
                      {loading ? (
                        <div className="text-center py-8">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                          <p className="mt-2 text-sm text-muted-foreground">Loading properties...</p>
                        </div>
                      ) : properties.length === 0 ? (
                        <div className="text-center py-8">
                          <p className="text-muted-foreground">No Google Analytics properties found.</p>
                          <p className="text-sm text-muted-foreground mt-2">
                            Make sure you have access to at least one GA4 property.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {properties.map((property) => (
                            <label
                              key={property.propertyId}
                              className="flex items-center space-x-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                            >
                              <input
                                type="radio"
                                name="property"
                                value={property.propertyId}
                                checked={selectedProperty === property.propertyId}
                                onChange={(e) => setSelectedProperty(e.target.value)}
                                className="h-4 w-4 text-blue-600"
                              />
                              <div className="flex-1">
                                <div className="font-medium text-[15px] text-foreground">{property.propertyName}</div>
                                <div className="text-sm text-muted-foreground">
                                  {property.accountName} • {property.propertyId}
                                </div>
                              </div>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Cluster (Action Buttons) */}
                  <div className="flex flex-col space-y-3">
                    <div className="flex space-x-3">
                      <Button 
                        variant="outline" 
                        onClick={onCancelPropertySelection}
                        className="flex-1 bg-[#E5E7EB] dark:bg-[#374151] text-[#111113] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#4B5563] text-[15px] font-medium"
                      >
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleSelectProperty}
                        disabled={loading || properties.length === 0 || !selectedProperty}
                        className="flex-1 bg-foreground text-background hover:bg-foreground/90 text-[15px] font-medium"
                      >
                        Connect Property
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                // Original Login Content
                <>
                  {/* Top Cluster (Fixed) */}
                  <div className="flex flex-col items-center text-center">
                    <div className="w-full max-w-sm">
                      <h1 className="text-[20px] font-medium leading-[1.4] text-foreground tracking-[-0.01em] text-center">
                        Measure AI Traffic & Revenue
                      </h1>
                    </div>
                  </div>

                  {/* Middle Cluster (Equidistant CTAs and Divider) */}
                  <div className="flex flex-col items-center justify-center flex-1">
                    <div className="w-full max-w-sm flex flex-col space-y-6">
                      <p className="text-[15px] font-normal leading-[1.6] text-muted-foreground text-center">
                        Connect Google Analytics to track sessions, conversions, and revenue from LLMs.
                      </p>
                      
                      <Button
                        variant="default"
                        type="button"
                        onClick={handleConnectGA4}
                        disabled={isConnecting}
                        className="w-full bg-foreground text-background hover:bg-foreground/90 text-[15px] font-medium"
                      >
                        <img
                          src="https://www.google.com/favicon.ico"
                          alt="Google"
                          className="w-4 h-4 mr-2"
                        />
                        Connect Google Analytics
                      </Button>

                      <div className="relative w-full">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gray-200 dark:border-gray-700" />
                        </div>
                        <div className="relative flex justify-center text-[13px] font-normal">
                          <span className="px-2 bg-white dark:bg-[#1B1C1E] text-muted-foreground">OR</span>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        type="button"
                        className="w-full bg-[#E5E7EB] dark:bg-[#374151] text-[#111113] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#4B5563] text-[15px] font-medium"
                      >
                        Configure Rankly SDK →
                      </Button>
                    </div>
                  </div>

                  {/* Bottom Cluster (Fixed) */}
                  <p className="text-[13px] font-normal leading-[1.6] tracking-[0.01em] text-muted-foreground/80 text-center">
                    to see how AI crawlers, bots, and agents interpret your website.
                  </p>
                </>
              )}
            </div>

            {/* RIGHT SECTION */}
            <div className="flex flex-col justify-between p-12 bg-[#F8F8F8] dark:bg-[#111113]">
              <LLMGrowthChart />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
