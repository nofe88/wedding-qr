import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { body, display } from '@/lib/fonts'
import ScanResult from './ScanResult'

// Opening this page only LOOKS UP the guest (p_confirm=false); it never checks anyone in.
export default async function ScanPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/login?next=/scan/${encodeURIComponent(token)}`)
  const { data } = await supabase.rpc('scan_guest', { p_token: token, p_confirm: false }).single()
  const r = (data ?? {}) as any
  return (
    <div className={`${display.variable} ${body.variable}`}>
      <ScanResult token={token} initial={{
        status: r.out_status ?? 'invalid', guestName: r.out_guest_name ?? null,
        eventTitle: r.out_event_title ?? null, checkedInAt: r.out_checked_in_at ?? null,
      }} />
    </div>
  )
}
