/**
 * Validation Utilities
 * Modular validation functions for API inputs
 */

import { DateRange } from '@/lib/constants/llm-traffic'

/**
 * Validate report creation request
 */
export function validateCreateReportRequest(data: any): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!data.url || typeof data.url !== 'string') {
    errors.push('url is required and must be a string')
  }

  if (!data.eventName || typeof data.eventName !== 'string') {
    errors.push('eventName is required and must be a string')
  }

  // Validate URL format
  if (data.url && !isValidUrlFormat(data.url)) {
    errors.push('url must be a valid URL format')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Validate date range parameter
 */
export function validateDateRange(dateRange: string): dateRange is DateRange {
  return dateRange === '7D' || dateRange === '14D' || dateRange === '30D'
}

/**
 * Validate pagination parameters
 */
export function validatePagination(offset: any, limit: any): {
  isValid: boolean
  offset: number
  limit: number
  errors: string[]
} {
  const errors: string[] = []
  let parsedOffset = 0
  let parsedLimit = 10

  if (offset !== undefined) {
    parsedOffset = parseInt(offset)
    if (isNaN(parsedOffset) || parsedOffset < 0) {
      errors.push('offset must be a non-negative number')
      parsedOffset = 0
    }
  }

  if (limit !== undefined) {
    parsedLimit = parseInt(limit)
    if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      errors.push('limit must be between 1 and 100')
      parsedLimit = 10
    }
  }

  return {
    isValid: errors.length === 0,
    offset: parsedOffset,
    limit: parsedLimit,
    errors,
  }
}

/**
 * Validate MongoDB ObjectId format
 */
export function isValidObjectId(id: string): boolean {
  return /^[a-f\d]{24}$/i.test(id)
}

/**
 * Validate URL format (basic check)
 */
function isValidUrlFormat(url: string): boolean {
  try {
    new URL(url.startsWith('http') ? url : `https://${url}`)
    return true
  } catch {
    // Check if it's at least a valid domain format
    return /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}(\/.*)?$/i.test(url)
  }
}

/**
 * Validate event name
 */
export function isValidEventName(eventName: string): boolean {
  // Event names should be alphanumeric with underscores
  return /^[a-z0-9_]+$/i.test(eventName)
}

/**
 * Sanitize string input
 */
export function sanitizeString(input: string, maxLength = 500): string {
  return input.trim().slice(0, maxLength)
}

