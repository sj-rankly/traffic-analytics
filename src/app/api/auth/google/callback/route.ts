import { NextRequest, NextResponse } from 'next/server'
import { writeSession } from '@/lib/session'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const error = searchParams.get('error')

    if (error) {
      console.error('OAuth callback error:', error)
      return NextResponse.redirect(
        new URL(`/agent-analytics?error=${error}`, request.url)
      )
    }

    if (!code) {
      return NextResponse.redirect(
        new URL('/agent-analytics?error=missing_code', request.url)
      )
    }

    const codeVerifier = request.cookies.get('code_verifier')?.value
    const returnUrl = request.cookies.get('return_url')?.value || '/agent-analytics'

    if (!codeVerifier) {
      return NextResponse.redirect(
        new URL('/agent-analytics?error=missing_code_verifier', request.url)
      )
    }

    // Exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID || '59339793151-8vanlgkv6ehvqgu13vdfpmp6f440hval.apps.googleusercontent.com',
        client_secret: process.env.GOOGLE_CLIENT_SECRET || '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',
        code,
        grant_type: 'authorization_code',
        redirect_uri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3005/api/auth/google/callback',
        code_verifier: codeVerifier,
      }),
    })

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text()
      console.error('Token exchange failed:', errorData)
      return NextResponse.redirect(
        new URL('/agent-analytics?error=token_exchange_failed', request.url)
      )
    }

    const tokens = await tokenResponse.json()
    console.log('Tokens received:', { 
      has_access: !!tokens.access_token, 
      has_refresh: !!tokens.refresh_token,
      expiry: tokens.expiry_date 
    })
    
    const { access_token, refresh_token, id_token, expiry_date } = tokens

    if (!access_token || !refresh_token) {
      console.error('Missing tokens:', { access: !!access_token, refresh: !!refresh_token })
      return NextResponse.redirect(
        new URL('/agent-analytics?error=no_tokens', request.url)
      )
    }

    // Get user info
    const userInfo = await getUserInfo(access_token)
    console.log('User info:', { id: userInfo.id, email: userInfo.email })

    // Save to MongoDB (isActive=false until property selected)
    try {
      const { connectToDatabase } = await import('@/lib/mongodb/client')
      const GAConnection = (await import('@/lib/mongodb/models/ga-connection')).default
      
      await connectToDatabase()
      
      // Check if connection already exists
      const existing = await GAConnection.findOne({
        userId: userInfo.id,
        deleted: { $ne: true }
      })

      const connectionData = {
        userId: userInfo.id,
        email: userInfo.email,
        accessToken: access_token,
        accessTokenExpiry: new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000),
        refreshToken: refresh_token,
        isActive: false, // Not active until property selected
        deleted: false
      }

      if (existing) {
        // Update existing connection
        await GAConnection.findByIdAndUpdate(existing._id, connectionData)
        console.log('✅ Updated existing GA connection in MongoDB:', userInfo.id)
      } else {
        // Create new connection
        await GAConnection.create(connectionData)
        console.log('✅ Created new GA connection in MongoDB:', userInfo.id)
      }
    } catch (mongoError) {
      console.error('⚠️ MongoDB save failed (will use session only):', mongoError)
    }

    // Create unified session
    const session = {
      userId: userInfo.id,
      email: userInfo.email,
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000), // 30 days
      propertyId: undefined, // to be set by user
    }

    // Write session using new helper
    await writeSession(session)
    console.log('Session created:', { userId: userInfo.id, email: userInfo.email })

    // Redirect to agent-analytics with oauth_complete flag (don't redirect to /platforms to avoid losing the flag)
    const response = NextResponse.redirect(new URL('/agent-analytics?oauth_complete=true&tab=platform', request.url))
    
    // Clear OAuth cookies
    response.cookies.delete('code_verifier')
    response.cookies.delete('return_url')

    return response
  } catch (error) {
    console.error('OAuth callback error:', error)
    return NextResponse.redirect(
      new URL('/agent-analytics?error=callback_error', request.url)
    )
  }
}

async function getUserInfo(accessToken: string) {
  const response = await fetch('https://www.googleapis.com/oauth2/v1/userinfo?access_token=' + accessToken)
  
  if (!response.ok) {
    const errorText = await response.text()
    console.error('User info failed:', response.status, errorText)
    throw new Error(`User info failed: ${response.status}`)
  }
  
  return response.json()
}
