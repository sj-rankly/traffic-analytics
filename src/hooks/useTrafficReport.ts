'use client'

import { useState, useEffect } from 'react'
import {
  ReportDetailResponse,
  ReportOverviewResponse,
  ReportTrafficSourceResponse,
  ReportTrafficOverTimeResponse,
  ReportTrafficBreakdownResponse,
  ReportTrafficPagesResponse,
  ReportStatus,
} from '@/types/api/llm-traffic'
import { DateRange } from '@/lib/constants/llm-traffic'

/**
 * Hook to create and manage an LLM traffic report
 */
export function useTrafficReport(url?: string, eventName = 'user_engagement') {
  const [reportId, setReportId] = useState<string | null>(null)
  const [status, setStatus] = useState<ReportStatus>(ReportStatus.INCOMPLETE)
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const createReport = async () => {
    if (!url) {
      setError('URL is required')
      return
    }

    setIsCreating(true)
    setError(null)

    try {
      const response = await fetch('/api/llm-traffic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url, eventName }),
      })

      if (!response.ok) {
        throw new Error('Failed to create report')
      }

      const data = await response.json()
      setReportId(data.reportId)
      setStatus(ReportStatus.INCOMPLETE)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsCreating(false)
    }
  }

  // Poll for report status
  useEffect(() => {
    if (!reportId || status === ReportStatus.COMPLETE || status === ReportStatus.FAILED) {
      return
    }

    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/llm-traffic/reports/${reportId}`)
        if (response.ok) {
          const data: ReportDetailResponse = await response.json()
          setStatus(data.status)

          if (data.status === ReportStatus.FAILED) {
            setError(data.errorMessage || 'Report generation failed')
          }
        }
      } catch (err) {
        console.error('Error polling report status:', err)
      }
    }, 5000) // Poll every 5 seconds

    return () => clearInterval(pollInterval)
  }, [reportId, status])

  return {
    reportId,
    status,
    error,
    isCreating,
    createReport,
    isComplete: status === ReportStatus.COMPLETE,
    isFailed: status === ReportStatus.FAILED,
  }
}

/**
 * Hook to fetch report overview
 */
export function useReportOverview(reportId: string | null, dateRange: DateRange = '7D') {
  const [data, setData] = useState<ReportOverviewResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!reportId) return

    const fetchData = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/llm-traffic/reports/${reportId}/overview?date_range=${dateRange}`
        )

        if (!response.ok) {
          throw new Error('Failed to fetch overview')
        }

        const json = await response.json()
        setData(json)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [reportId, dateRange])

  return { data, loading, error }
}

/**
 * Hook to fetch traffic source breakdown
 */
export function useTrafficSource(reportId: string | null, dateRange: DateRange = '7D') {
  const [data, setData] = useState<ReportTrafficSourceResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!reportId) return

    const fetchData = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/llm-traffic/reports/${reportId}/traffic-source?date_range=${dateRange}`
        )

        if (!response.ok) {
          throw new Error('Failed to fetch traffic source')
        }

        const json = await response.json()
        setData(json)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [reportId, dateRange])

  return { data, loading, error }
}

/**
 * Hook to fetch traffic over time
 */
export function useTrafficOverTime(reportId: string | null, dateRange: DateRange = '7D') {
  const [data, setData] = useState<ReportTrafficOverTimeResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!reportId) return

    const fetchData = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/llm-traffic/reports/${reportId}/traffic-over-time?date_range=${dateRange}`
        )

        if (!response.ok) {
          throw new Error('Failed to fetch traffic over time')
        }

        const json = await response.json()
        setData(json)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [reportId, dateRange])

  return { data, loading, error }
}

/**
 * Hook to fetch traffic breakdown
 */
export function useTrafficBreakdown(reportId: string | null, dateRange: DateRange = '7D') {
  const [data, setData] = useState<ReportTrafficBreakdownResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!reportId) return

    const fetchData = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/llm-traffic/reports/${reportId}/traffic-breakdown?date_range=${dateRange}`
        )

        if (!response.ok) {
          throw new Error('Failed to fetch traffic breakdown')
        }

        const json = await response.json()
        setData(json)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [reportId, dateRange])

  return { data, loading, error }
}

/**
 * Hook to fetch traffic pages with pagination
 */
export function useTrafficPages(
  reportId: string | null,
  dateRange: DateRange = '14D',
  offset = 0,
  limit = 10
) {
  const [data, setData] = useState<ReportTrafficPagesResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!reportId) return

    const fetchData = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/llm-traffic/reports/${reportId}/traffic-pages?date_range=${dateRange}&offset=${offset}&limit=${limit}`
        )

        if (!response.ok) {
          throw new Error('Failed to fetch traffic pages')
        }

        const json = await response.json()
        setData(json)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [reportId, dateRange, offset, limit])

  return { data, loading, error }
}

