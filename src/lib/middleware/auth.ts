import { NextRequest } from 'next/server'

export interface AuthUser {
  userId: string
  clientId: string
  email?: string
}

/**
 * Verify JWT token from request headers
 */
export async function verifyAuth(request: NextRequest): Promise<AuthUser | null> {
  try {
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null
    }

    const token = authHeader.substring(7)
    const secret = process.env.JWT_SECRET

    if (!secret) {
      throw new Error('JWT_SECRET not configured')
    }

    // Simple base64 decode for now
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString())
    
    // Check if token is expired
    if (decoded.expiresAt && Date.now() > decoded.expiresAt) {
      return null
    }

    return {
      userId: decoded.userId,
      clientId: decoded.clientId || 'default',
      email: decoded.email,
    }
  } catch (error) {
    console.error('Auth verification error:', error)
    return null
  }
}

/**
 * Verify static JWT token (for public endpoints)
 */
export async function verifyStaticToken(request: NextRequest): Promise<boolean> {
  try {
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return false
    }

    const token = authHeader.substring(7)
    const secret = process.env.JWT_SECRET

    if (!secret) {
      throw new Error('JWT_SECRET not configured')
    }

    // Simple base64 decode for now
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString())
    
    // Check if token has 'action' field for static tokens
    return decoded.action === 'public_read'
  } catch (error) {
    console.error('Static token verification error:', error)
    return false
  }
}

/**
 * Generate a static JWT token for public access
 */
export function generateStaticToken(expiresInHours = 24): string {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    throw new Error('JWT_SECRET not configured')
  }

  const currentTime = Math.floor(Date.now() / 1000)
  const expirationTime = currentTime + expiresInHours * 3600

  const payload = {
    action: 'public_read',
    iat: currentTime,
    exp: expirationTime,
  }

  // Simple base64 encoding for now
  return Buffer.from(JSON.stringify(payload)).toString('base64')
}

