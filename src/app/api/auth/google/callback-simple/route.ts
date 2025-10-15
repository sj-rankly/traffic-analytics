import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const error = searchParams.get('error')

    console.log('OAuth callback - code:', code ? 'present' : 'missing')
    console.log('OAuth callback - error:', error)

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

    console.log('Exchanging code for tokens...')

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

    console.log('Token response status:', tokenResponse.status)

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
    
    const { access_token, refresh_token } = tokens

    if (!access_token || !refresh_token) {
      console.error('Missing tokens:', { access: !!access_token, refresh: !!refresh_token })
      return NextResponse.redirect(
        new URL('/agent-analytics?error=no_tokens', request.url)
      )
    }

    // Get user info
    console.log('Fetching user info...')
    const userInfo = await getUserInfo(access_token)
    console.log('User info received:', { id: userInfo.id, email: userInfo.email })

    // Create session token (without MongoDB for now)
    const sessionData = {
      userId: userInfo.id,
      email: userInfo.email,
      name: userInfo.name,
      picture: userInfo.picture,
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
    }
    
    const sessionToken = Buffer.from(JSON.stringify(sessionData)).toString('base64')

    // Redirect to property selection page
    const response = NextResponse.redirect(new URL('/agent-analytics/setup', request.url))
    
    // Clear OAuth cookies
    response.cookies.delete('code_verifier')
    response.cookies.delete('return_url')

    // Set session token cookie
    response.cookies.set('session_token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    })

    console.log('OAuth callback completed successfully')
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
