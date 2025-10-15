import { redirect } from 'next/navigation'

export default function HomePage() {
  // Automatically redirect to agent-analytics
  redirect('/agent-analytics')
}
