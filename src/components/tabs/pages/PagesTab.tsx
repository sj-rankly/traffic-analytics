/**
 * Pages Tab - Rankly Design System
 *
 * Shows page-level performance with Rankly's design patterns
 */

'use client'

import type { Range } from '@/types/traffic'
import { UnifiedCard, UnifiedCardContent } from '@/components/ui/unified-card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Info } from 'lucide-react'

interface PagesTabProps {
  range: Range
  realLLMData?: any
}

export function PagesTab({ range, realLLMData }: PagesTabProps) {
  console.log('[PagesTab] Received data:', {
    hasRealLLMData: !!realLLMData,
    dataStructure: realLLMData ? Object.keys(realLLMData) : null,
    dataDataStructure: realLLMData?.data ? Object.keys(realLLMData.data) : null,
    hasPages: realLLMData?.data?.pages ? realLLMData.data.pages.length : 0,
    pagesData: realLLMData?.data?.pages ? realLLMData.data.pages.slice(0, 2) : null
  })

  // Function to get provider favicon URL (Ultra HD)
  const getProviderFaviconUrl = (provider: string): string => {
    const faviconMap: { [key: string]: string } = {
      'ChatGPT': 'https://chatgpt.com/favicon.ico',
      'Claude': 'https://www.google.com/s2/favicons?domain=claude.ai&sz=128',
      'Gemini': 'https://www.google.com/s2/favicons?domain=gemini.google.com&sz=128',
      'Perplexity': 'https://www.google.com/s2/favicons?domain=perplexity.ai&sz=128',
      'Copilot': 'https://www.google.com/s2/favicons?domain=copilot.microsoft.com&sz=128',
      'Bard': 'https://www.google.com/s2/favicons?domain=bard.google.com&sz=128',
    }
    return faviconMap[provider] || 'https://chatgpt.com/favicon.ico'
  }

  // If no real data, show empty state
  if (!realLLMData || !realLLMData.data?.pages || realLLMData.data.pages.length === 0) {
    return (
      <div>
        <UnifiedCard className="w-full">
          <UnifiedCardContent className="p-6">
            <div className="space-y-4">
              <div>
                <h2 className="text-foreground">Page Performance</h2>
                <p className="body-text text-muted-foreground mt-1">
                  No real data available. Please connect to GA4 and sync data.
                </p>
              </div>
            </div>
          </UnifiedCardContent>
        </UnifiedCard>
      </div>
    )
  }

  const pages = realLLMData.data?.pages || []

  return (
    <div>
      <UnifiedCard className="w-full">
        <UnifiedCardContent className="p-4">
          <div className="space-y-4">
            {/* Header */}
            <div>
              <h2 className="text-foreground">Page Performance</h2>
              <p className="body-text text-muted-foreground mt-1">
                LLM traffic metrics by page
              </p>
            </div>

            {/* Page Performance Table - Standard ShadCN Design */}
            <div className="border rounded-lg overflow-x-auto">
              <TooltipProvider>
                <Table className="min-w-[1860px] table-fixed">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[320px] text-left">
                        <div className="cursor-pointer hover:bg-muted/50 p-1 rounded text-left">
                          Page
                        </div>
                      </TableHead>
                      <TableHead className="w-[150px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>LLM Sessions</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Number of sessions from LLM providers to this page</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[200px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>Session Quality Score</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Session Quality Score - measures engagement depth and page value</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[160px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>Content Group</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Page content category (blog, product, pricing, docs)</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[160px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>Conversion Rate</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Percentage of LLM sessions that resulted in conversions</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[140px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>Bounce Rate</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Percentage of single-page sessions without engagement</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[150px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>Page Type</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Page classification (landing, content, product, support)</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[150px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>Time on Page</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Average time LLM users spend on this page</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[160px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>LLM Journey</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Position in LLM user journey (entry, middle, exit)</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[140px] text-center">
                        <div className="flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                          <span>Top Provider</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-gray-400 hover:text-blue-400 cursor-help transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-center">
                              <p className="text-center">Primary LLM provider driving traffic to this page</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pages.slice(0, 20).map((page: any, index: number) => (
                      <TableRow
                        key={index}
                        className="hover:bg-muted/50 transition-colors"
                      >
                        <TableCell className="w-[320px] text-left align-top">
                          <div className="space-y-0.5 p-1">
                            <div className="font-medium text-foreground truncate">
                              {page.title || 'Untitled Page'}
                            </div>
                            <div className="text-sm text-muted-foreground truncate">
                              <a
                                href={page.url || page.pagePath || '#'}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-blue-400 transition-colors cursor-pointer"
                                onClick={(e) => {
                                  const url = page.url || page.pagePath;
                                  if (!url) {
                                    e.preventDefault();
                                    return;
                                  }
                                  // Ensure URL has protocol
                                  const fullUrl = url.startsWith('http') ? url : `https://${url}`;
                                  window.open(fullUrl, '_blank');
                                  e.preventDefault();
                                }}
                              >
                                {page.url || page.pagePath || 'Unknown URL'}
                              </a>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="w-[150px] text-center p-1">
                          <span className="font-medium text-foreground">
                            {page.sessions?.toLocaleString() || '0'}
                          </span>
                        </TableCell>
                        <TableCell className="w-[200px] text-center p-1">
                          <span className={`font-medium ${
                            (page.sqs || 0) >= 90 ? 'text-green-600' :
                            (page.sqs || 0) >= 70 ? 'text-blue-600' :
                            (page.sqs || 0) >= 50 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {(page.sqs || 0).toFixed(1)}
                          </span>
                        </TableCell>
                        <TableCell className="w-[160px] text-center p-1">
                          <Badge
                            variant="outline"
                            className={`text-xs capitalize ${
                              (page.contentGroup || '').toLowerCase() === 'blog' ? 'border-blue-500 text-blue-600' :
                              (page.contentGroup || '').toLowerCase() === 'product' ? 'border-green-500 text-green-600' :
                              (page.contentGroup || '').toLowerCase() === 'pricing' ? 'border-purple-500 text-purple-600' :
                              (page.contentGroup || '').toLowerCase() === 'docs' ? 'border-orange-500 text-orange-600' :
                              'border-gray-500 text-gray-600'
                            }`}
                          >
                            {page.contentGroup || 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell className="w-[160px] text-center p-1">
                          <span className="font-medium text-foreground">
                            {((page.conversionRate || 0) * 100).toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell className="w-[140px] text-center p-1">
                          <span className={`font-medium ${
                            (page.bounce || 0) <= 30 ? 'text-green-600' :
                            (page.bounce || 0) <= 50 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {((page.bounce || 0) * 100).toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell className="w-[150px] text-center p-1">
                          <Badge
                            variant="outline"
                            className={`text-xs capitalize ${
                              (page.pageType || '').toLowerCase() === 'landing' ? 'border-purple-500 text-purple-600' :
                              (page.pageType || '').toLowerCase() === 'content' ? 'border-blue-500 text-blue-600' :
                              (page.pageType || '').toLowerCase() === 'product' ? 'border-green-500 text-green-600' :
                              (page.pageType || '').toLowerCase() === 'support' ? 'border-orange-500 text-orange-600' :
                              'border-gray-500 text-gray-600'
                            }`}
                          >
                            {page.pageType || 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell className="w-[150px] text-center p-1">
                          <span className="font-medium text-foreground">
                            {Math.round(page.timeOnPage || 0)}s
                          </span>
                        </TableCell>
                        <TableCell className="w-[160px] text-center p-1">
                          <div className="flex items-center justify-center gap-1">
                            <span className={`text-xs font-medium ${
                              (page.llmJourney || '').toLowerCase() === 'entry' ? 'text-green-600' :
                              (page.llmJourney || '').toLowerCase() === 'middle' ? 'text-blue-600' :
                              (page.llmJourney || '').toLowerCase() === 'exit' ? 'text-red-600' :
                              'text-gray-600'
                            }`}>
                              {(page.llmJourney || 'Unknown').charAt(0).toUpperCase() + (page.llmJourney || 'Unknown').slice(1)}
                            </span>
                            <span className={`w-2 h-2 rounded-full ${
                              (page.llmJourney || '').toLowerCase() === 'entry' ? 'bg-green-500' :
                              (page.llmJourney || '').toLowerCase() === 'middle' ? 'bg-blue-500' :
                              (page.llmJourney || '').toLowerCase() === 'exit' ? 'bg-red-500' :
                              'bg-gray-500'
                            }`}></span>
                          </div>
                        </TableCell>
                        <TableCell className="w-[140px] text-center p-1">
                          <div className="flex items-center justify-center">
                            <img
                              src={getProviderFaviconUrl(page.provider)}
                              alt={page.provider || 'Unknown provider'}
                              title={page.provider || 'Unknown provider'}
                              className="w-5 h-5"
                              onError={(e) => {
                                // Try fallback favicon
                                if (e.currentTarget.src !== 'https://www.google.com/s2/favicons?domain=openai.com&sz=128') {
                                  e.currentTarget.src = 'https://www.google.com/s2/favicons?domain=openai.com&sz=128';
                                } else {
                                  // Show provider name as fallback
                                  e.currentTarget.style.display = 'none';
                                  const nextSibling = e.currentTarget.nextSibling as HTMLElement;
                                  if (nextSibling) {
                                    nextSibling.style.display = 'block';
                                  }
                                }
                              }}
                            />
                            <span className="text-xs font-medium hidden">{page.provider || 'Unknown'}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TooltipProvider>
            </div>
          </div>
        </UnifiedCardContent>
      </UnifiedCard>
    </div>
  )
}
