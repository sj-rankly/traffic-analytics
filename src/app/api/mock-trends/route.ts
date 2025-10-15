import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dateRange = searchParams.get('dateRange') || '7 days'
    
    // Generate mock trend data based on date range
    const days = dateRange === '7 days' ? 7 : dateRange === '30 days' ? 30 : 90
    
    const chartData = []
    const today = new Date()
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      
      const dateString = date.toISOString().split('T')[0].replace(/-/g, '')
      const formattedDate = formatDateForChart(dateString)
      
      // Generate realistic mock data with some randomness
      const baseValue = 100 + Math.random() * 50
      
      chartData.push({
        date: formattedDate,
        'Organic Search': Math.round(baseValue + Math.random() * 20),
        'Direct': Math.round(baseValue * 0.8 + Math.random() * 15),
        'Social': Math.round(baseValue * 0.6 + Math.random() * 10),
        'Paid Search': Math.round(baseValue * 0.4 + Math.random() * 8),
        'Referral': Math.round(baseValue * 0.3 + Math.random() * 6),
        'LLM': Math.round(baseValue * 0.5 + Math.random() * 12), // LLM traffic
        'Other': Math.round(baseValue * 0.2 + Math.random() * 4),
      })
    }
    
    console.log('Generated mock trend data:', chartData.length, 'days')
    
    return NextResponse.json({
      success: true,
      data: chartData
    })
    
  } catch (error) {
    console.error('Error generating mock trends:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

function formatDateForChart(dateString: string): string {
  const year = dateString.substring(0, 4)
  const month = dateString.substring(4, 6)
  const day = dateString.substring(6, 8)
  
  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  
  return `${monthNames[date.getMonth()]} ${date.getDate()}`
}
