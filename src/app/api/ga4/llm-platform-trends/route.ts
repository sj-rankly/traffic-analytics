import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const dateRange = searchParams.get('dateRange') || '7 days'

  try {
    // Return mock LLM platform trends data
    // This should show trends for ChatGPT, Claude, Gemini, etc.
    const mockTrendData = [
      {
        date: '2024-10-09',
        'ChatGPT': 12,
        'Claude': 8,
        'Gemini': 5,
        'Other LLM': 3
      },
      {
        date: '2024-10-10',
        'ChatGPT': 15,
        'Claude': 9,
        'Gemini': 6,
        'Other LLM': 4
      },
      {
        date: '2024-10-11',
        'ChatGPT': 18,
        'Claude': 11,
        'Gemini': 7,
        'Other LLM': 5
      },
      {
        date: '2024-10-12',
        'ChatGPT': 16,
        'Claude': 10,
        'Gemini': 8,
        'Other LLM': 4
      },
      {
        date: '2024-10-13',
        'ChatGPT': 20,
        'Claude': 12,
        'Gemini': 9,
        'Other LLM': 6
      },
      {
        date: '2024-10-14',
        'ChatGPT': 22,
        'Claude': 13,
        'Gemini': 10,
        'Other LLM': 7
      }
    ]

    return NextResponse.json({
      success: true,
      data: mockTrendData
    })
  } catch (error) {
    console.error('Error in LLM platform trends API:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch LLM platform trends data' 
    }, { status: 500 })
  }
}
