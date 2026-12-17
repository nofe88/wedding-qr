import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { mapGuestRow } from '@/lib/guests'
import { body, display } from '@/lib/fonts'
import GuestManager from './GuestManager'

export default async function GuestsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/login?next=/dashboard/events/${eventId}/guests`)

  const { data: event } = await supabase.from('events').select('id,title').eq('id', eventId).maybeSingle()
  if (!event) notFound()

  const { data } = await supabase.from('guests')
    .select('id,name,checked_in_at,guest_qr_tokens(token)').eq('event_id', eventId).order('created_at', { ascending: false })

  return (
    <div className={`${display.variable} ${body.variable}`}>
      <GuestManager eventId={eventId} eventTitle={event.title} initial={(data ?? []).map(mapGuestRow)} />
    </div>
  )
}
