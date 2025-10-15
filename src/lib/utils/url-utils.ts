/**
 * URL Utilities
 * Modular functions for URL processing and validation
 */

/**
 * Clean URL by removing protocol and trailing slash
 */
export function cleanUrl(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '')
}

/**
 * Convert URL to regex pattern for GA4 filtering
 */
export function convertUrlToRegex(url: string): string {
  // Remove protocol
  let cleanedUrl = url.replace(/^https?:\/\//, '')
  
  // Remove trailing slash
  cleanedUrl = cleanedUrl.replace(/\/$/, '')
  
  // Escape special regex characters
  cleanedUrl = cleanedUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  
  // Create regex pattern that matches the URL with optional protocol and trailing slash
  return `^https?://${cleanedUrl}(/.*)?$`
}

/**
 * Extract domain from URL
 */
export function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`)
    return urlObj.hostname
  } catch {
    return url
  }
}

/**
 * Extract path from URL
 */
export function extractPath(url: string): string {
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`)
    return urlObj.pathname
  } catch {
    return '/'
  }
}

/**
 * Validate URL format
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url.startsWith('http') ? url : `https://${url}`)
    return true
  } catch {
    return false
  }
}

/**
 * Extract title from URL path
 */
export function extractTitleFromUrl(url: string): string {
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`)
    const pathname = urlObj.pathname

    // Extract last segment
    const segments = pathname.split('/').filter(Boolean)
    if (segments.length === 0) return 'Homepage'

    const lastSegment = segments[segments.length - 1]
    
    // Convert kebab-case or snake_case to Title Case
    return lastSegment
      .replace(/[-_]/g, ' ')
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  } catch {
    return 'Untitled Page'
  }
}

