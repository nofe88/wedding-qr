import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { cleanName, mapGuestRow } from '@/lib/guests'

type Ctx = { params: Promise<{ eventId: string }> }

export async function GET(_: Request, { params }: Ctx) {
  const { eventId } = await params
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('guests').select('id,name,checked_in_at,guest_qr_tokens(token)')
    .eq('event_id', eventId).order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: 'تعذّر تحميل القائمة.' }, { status: 500 })
  return NextResponse.json((data ?? []).map(mapGuestRow))
}

export async function POST(req: Request, { params }: Ctx) {
  const { eventId } = await params
  const body = await req.json().catch(() => null)
  const name = cleanName(body?.name)
  if (!name) return NextResponse.json({ error: 'اكتب اسم الضيف (حتى 120 حرفاً).' }, { status: 400 })

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('add_guest', { p_event_id: eventId, p_name: name }).single()
  if (error) {
    const m = error.message
    if (m.includes('forbidden')) return NextResponse.json({ error: 'لا تملك صلاحية على هذه المناسبة.' }, { status: 403 })
    if (m.includes('guest_limit')) return NextResponse.json({ error: 'وصلت إلى الحد الأقصى لعدد الضيوف.' }, { status: 409 })
    return NextResponse.json({ error: 'تعذّرت إضافة الضيف.' }, { status: 500 })
  }
  const r = data as any
  return NextResponse.json({ id: r.out_guest_id, name: r.out_name, token: r.out_token, checkedInAt: null }, { status: 201 })
}
