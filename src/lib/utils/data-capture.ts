/**
 * Data Capture Utilities for LLM Platform → Page Relationships
 * 
 * This file provides utilities to capture and store real data relationships
 * from the analytics dashboard for reference and debugging.
 */

import { PlatformPageRelationship, SankeyLink } from '../data/platform-page-relationships'

export interface CapturedData {
  timestamp: string
  dateRange: string
  platformRelationships: PlatformPageRelationship[]
  sankeyData: SankeyLink[]
  summary: {
    totalSessions: number
    totalPages: number
    totalPlatforms: number
  }
}

/**
 * Capture platform → page data from console logs
 * Call this function in the browser console to capture current data
 */
export function capturePlatformPageData(): string {
  const script = `
    // Run this in browser console to capture current data
    (function() {
      const capturedData = {
        timestamp: new Date().toISOString(),
        dateRange: '7 days', // Update based on current selection
        platformRelationships: [],
        sankeyData: [],
        summary: {
          totalSessions: 0,
          totalPages: 0,
          totalPlatforms: 0
        }
      };
      
      // This would be populated from the actual console logs
      console.log('📊 CAPTURED DATA:', capturedData);
      console.log('Copy this data to update the reference files');
      
      return capturedData;
    })();
  `
  
  return script
}

/**
 * Parse console log data into structured format
 */
export function parseConsoleData(consoleLogs: string[]): CapturedData {
  const platformBreakdown: PlatformPageRelationship[] = []
  const sankeyLinks: SankeyLink[] = []
  
  // Parse platform breakdown from console logs
  let currentPlatform = ''
  let currentPages: any[] = []
  
  consoleLogs.forEach(log => {
    // Match platform headers like "🤖 CHATGPT (105 total sessions):"
    const platformMatch = log.match(/🤖 (\w+) \((\d+) total sessions\):/)
    if (platformMatch) {
      // Save previous platform if exists
      if (currentPlatform && currentPages.length > 0) {
        platformBreakdown.push({
          platform: currentPlatform.toLowerCase(),
          provider: currentPlatform,
          totalSessions: currentPages.reduce((sum, p) => sum + p.sessions, 0),
          pages: currentPages
        })
      }
      
      // Start new platform
      currentPlatform = platformMatch[1]
      currentPages = []
    }
    
    // Match page entries like "  1. Landing Page - 45 sessions"
    const pageMatch = log.match(/\s+\d+\.\s+(.+?)\s+-\s+(\d+)\s+sessions/)
    if (pageMatch && currentPlatform) {
      const pageTitle = pageMatch[1]
      const sessions = parseInt(pageMatch[2])
      
      currentPages.push({
        pageTitle,
        pagePath: `/${pageTitle.toLowerCase().replace(/\s+/g, '-')}`,
        sessions,
        percentage: 0 // Will be calculated later
      })
      
      // Add to Sankey data
      sankeyLinks.push({
        from: currentPlatform,
        to: pageTitle,
        value: sessions
      })
    }
  })
  
  // Save last platform
  if (currentPlatform && currentPages.length > 0) {
    platformBreakdown.push({
      platform: currentPlatform.toLowerCase(),
      provider: currentPlatform,
      totalSessions: currentPages.reduce((sum, p) => sum + p.sessions, 0),
      pages: currentPages
    })
  }
  
  // Calculate percentages
  const totalSessions = platformBreakdown.reduce((sum, rel) => sum + rel.totalSessions, 0)
  platformBreakdown.forEach(rel => {
    rel.pages.forEach(page => {
      page.percentage = rel.totalSessions > 0 ? (page.sessions / rel.totalSessions * 100) : 0
    })
  })
  
  return {
    timestamp: new Date().toISOString(),
    dateRange: '7 days',
    platformRelationships: platformBreakdown,
    sankeyData: sankeyLinks,
    summary: {
      totalSessions,
      totalPages: platformBreakdown.reduce((sum, rel) => sum + rel.pages.length, 0),
      totalPlatforms: platformBreakdown.length
    }
  }
}

/**
 * Generate data export for reference files
 */
export function generateDataExport(capturedData: CapturedData): string {
  const exportData = {
    // Update the reference file with this data
    CURRENT_PLATFORM_DATA: capturedData.platformRelationships,
    CURRENT_SANKEY_DATA: capturedData.sankeyData,
    LAST_UPDATED: capturedData.timestamp,
    SUMMARY: capturedData.summary
  }
  
  return JSON.stringify(exportData, null, 2)
}

/**
 * Console helper to capture current data
 * Add this to browser console to capture real data
 */
export const CONSOLE_CAPTURE_SCRIPT = `
// Copy and paste this into browser console to capture current data
(function() {
  console.log('🔍 Capturing current platform → page data...');
  
  // This will capture the data from the current page state
  const captureData = () => {
    // Look for the platform breakdown in the DOM or state
    const platformCards = document.querySelectorAll('[data-platform]');
    const capturedData = {
      timestamp: new Date().toISOString(),
      platformRelationships: [],
      sankeyData: []
    };
    
    platformCards.forEach(card => {
      const platform = card.getAttribute('data-platform');
      const sessions = card.querySelector('[data-sessions]')?.textContent;
      const pages = Array.from(card.querySelectorAll('[data-page]')).map(pageEl => ({
        pageTitle: pageEl.getAttribute('data-page'),
        sessions: parseInt(pageEl.getAttribute('data-sessions') || '0')
      }));
      
      if (platform && sessions) {
        capturedData.platformRelationships.push({
          platform: platform.toLowerCase(),
          provider: platform,
          totalSessions: parseInt(sessions),
          pages: pages
        });
      }
    });
    
    console.log('📊 CAPTURED DATA:', capturedData);
    console.log('Copy this data to update the reference files');
    
    return capturedData;
  };
  
  captureData();
})();
`
