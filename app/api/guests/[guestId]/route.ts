import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { cleanName } from '@/lib/guests'

type Ctx = { params: Promise<{ guestId: string }> }

// Renaming never touches the token, so an already printed QR stays valid.
export async function PATCH(req: Request, { params }: Ctx) {
  const { guestId } = await params
  const body = await req.json().catch(() => null)
  const name = cleanName(body?.name)
  if (!name) return NextResponse.json({ error: 'اكتب اسم الضيف (حتى 120 حرفاً).' }, { status: 400 })
  const supabase = await createClient()
  const { data, error } = await supabase.from('guests')
    .update({ name, updated_at: new Date().toISOString() }).eq('id', guestId).select('id,name').maybeSingle()
  if (error) return NextResponse.json({ error: 'تعذّر حفظ التعديل.' }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'الضيف غير موجود.' }, { status: 404 })
  return NextResponse.json(data)
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { guestId } = await params
  const supabase = await createClient()
  const { data, error } = await supabase.from('guests').delete().eq('id', guestId).select('id')
  if (error) return NextResponse.json({ error: 'تعذّر حذف الضيف.' }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'الضيف غير موجود.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
