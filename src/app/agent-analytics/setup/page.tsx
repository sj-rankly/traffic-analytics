'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface GAProperty {
  accountId: string
  accountName: string
  propertyId: string
  propertyName: string
  measurementId?: string
}

interface GAAccount {
  accountId: string
  accountName: string
  properties: Array<{
    propertyId: string
    propertyName: string
  }>
}

export default function GASetupPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [accounts, setAccounts] = useState<GAAccount[]>([])
  const [selectedProperty, setSelectedProperty] = useState<GAProperty | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchAccountsAndProperties()
  }, [])

  const fetchAccountsAndProperties = async () => {
    try {
      const response = await fetch('/api/ga4/accounts-properties')
      const data = await response.json()
      
      if (data.success) {
        setAccounts(data.data.accounts || [])
      } else {
        console.error('Failed to fetch accounts:', data.error)
      }
    } catch (error) {
      console.error('Error fetching accounts:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePropertySelect = (account: GAAccount, property: { propertyId: string; propertyName: string }) => {
    setSelectedProperty({
      accountId: account.accountId,
      accountName: account.accountName,
      propertyId: property.propertyId,
      propertyName: property.propertyName,
    })
  }

  const handleSaveSelection = async () => {
    if (!selectedProperty) return

    setSaving(true)
    try {
      const response = await fetch('/api/ga4/save-property', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: selectedProperty.accountId,
          propertyId: selectedProperty.propertyId,
        }),
      })

      const data = await response.json()
      
      if (data.success) {
        // Redirect to dashboard
        router.push('/agent-analytics')
      } else {
        console.error('Failed to save property:', data.error)
        alert('Failed to save property selection')
      }
    } catch (error) {
      console.error('Error saving property:', error)
      alert('Error saving property selection')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your GA4 properties...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className="flex-shrink-0">
        <div className="w-64 bg-background border-r border-border flex flex-col h-full">
          {/* Header */}
          <div className="p-6">
            <h1 className="brand text-2xl tracking-tight">Rankly</h1>
          </div>
          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4">
            <div className="space-y-1">
              <div className="w-full justify-start h-10 px-3 body-text bg-accent text-accent-foreground rounded-md flex items-center">
                <span className="mr-3 h-4 w-4">📊</span>
                Traffic Analytics
              </div>
            </div>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-auto bg-gray-50 dark:bg-neutral-950">
          <div className="container mx-auto p-6 max-w-4xl">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900">Select Your GA4 Property</h1>
              <p className="text-gray-600 mt-2">Choose the Google Analytics 4 property you want to track</p>
            </div>

      <div className="space-y-4">
        {accounts.map((account) => (
          <Card key={account.accountId}>
            <CardHeader>
              <CardTitle>{account.accountName}</CardTitle>
              <CardDescription>Account ID: {account.accountId}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {account.properties.map((property) => (
                  <div
                    key={property.propertyId}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedProperty?.propertyId === property.propertyId
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                    onClick={() => handlePropertySelect(account, property)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{property.propertyName}</p>
                        <p className="text-sm text-gray-500">Property ID: {property.propertyId}</p>
                      </div>
                      {selectedProperty?.propertyId === property.propertyId && (
                        <div className="text-blue-600">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedProperty && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm font-medium text-blue-900">Selected Property:</p>
          <p className="text-blue-700">{selectedProperty.propertyName} ({selectedProperty.propertyId})</p>
        </div>
      )}

      <div className="mt-6 flex gap-4">
        <Button
          onClick={handleSaveSelection}
          disabled={!selectedProperty || saving}
          className="flex-1"
        >
          {saving ? 'Saving...' : 'Continue to Dashboard'}
        </Button>
        <Button
          variant="outline"
          onClick={() => router.push('/agent-analytics')}
          disabled={saving}
        >
          Cancel
        </Button>
      </div>
            </div>
          </main>
        </div>
      </div>
    )
}

