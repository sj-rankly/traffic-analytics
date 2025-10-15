import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl
  
  // Don't redirect if oauth_complete is present (user just came back from OAuth)
  if (searchParams.has('oauth_complete')) {
    console.log('🔄 [middleware] OAuth complete detected, allowing through')
    return NextResponse.next()
  }
  
  // Only redirect if there's no tab parameter
  if ((pathname === '/' || pathname === '/agent-analytics') && !searchParams.has('tab')) {
    console.log('🔄 [middleware] No tab param, redirecting to /platforms')
    const url = req.nextUrl.clone()
    url.pathname = '/agent-analytics/platforms'
    return NextResponse.redirect(url)
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: ['/', '/agent-analytics'],
}
