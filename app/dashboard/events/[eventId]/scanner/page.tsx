import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { body, display } from '@/lib/fonts'
import Scanner from './Scanner'

export default async function ScannerPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/login?next=/dashboard/events/${eventId}/scanner`)

  const { data: event } = await supabase.from('events').select('id,title').eq('id', eventId).maybeSingle()
  if (!event) notFound()

  const [{ count: total }, { count: arrived }] = await Promise.all([
    supabase.from('guests').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
    supabase.from('guests').select('id', { count: 'exact', head: true }).eq('event_id', eventId).not('checked_in_at', 'is', null),
  ])

  return (
    <div className={`${display.variable} ${body.variable}`}>
      <Scanner eventId={eventId} eventTitle={event.title} total={total ?? 0} initialArrived={arrived ?? 0} />
    </div>
  )
}
