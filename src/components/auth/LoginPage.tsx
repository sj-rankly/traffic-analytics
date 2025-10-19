'use client'

import { LoginForm } from "@/components/login-form"

interface LoginPageProps {
  onConnectionComplete?: () => void
  showPropertySelection?: boolean
  onPropertySelected?: (property: any) => void
  onCancelPropertySelection?: () => void
}

export function LoginPage({ 
  onConnectionComplete, 
  showPropertySelection = false, 
  onPropertySelected, 
  onCancelPropertySelection 
}: LoginPageProps) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-4xl">
        <LoginForm 
          onConnectionComplete={onConnectionComplete}
          showPropertySelection={showPropertySelection}
          onPropertySelected={onPropertySelected}
          onCancelPropertySelection={onCancelPropertySelection}
        />
      </div>
    </div>
  )
}
