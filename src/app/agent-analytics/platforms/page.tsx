import { redirect } from 'next/navigation'

export default function PlatformsPage() {
  // Redirect to the main agent-analytics page with platform tab active
  redirect('/agent-analytics?tab=platform')
}
