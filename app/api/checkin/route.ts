import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const token = typeof body?.token === 'string' ? body.token : ''
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('scan_guest', { p_token: token, p_confirm: true }).single()
  if (error || !data) return NextResponse.json({ status: 'error' }, { status: 500 })
  const r = data as any
  return NextResponse.json({
    status: r.out_status, guestName: r.out_guest_name, eventTitle: r.out_event_title, checkedInAt: r.out_checked_in_at,
  })
}
