'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function NewEventForm({ userId }: { userId: string }) {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    setBusy(true); setError(null)
    const { data, error } = await createClient().from('events').insert({ owner_id: userId, title: t }).select('id').single()
    if (error || !data) { setError('تعذّر إنشاء المناسبة.'); setBusy(false); return }
    router.push(`/dashboard/events/${data.id}/guests`)
  }

  return (
    <form onSubmit={submit} className="border border-[#C6A36B] bg-[#E9DFD1]/60 p-4">
      <label htmlFor="title" className="mb-2 block text-sm font-medium">اسم المناسبة</label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="مثال: زواج نوف وسلطان" autoComplete="off"
          className="min-w-0 flex-1 border border-[#C6A36B] bg-white px-4 py-3 text-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#641F32]" />
        <button disabled={busy || !title.trim()} className="bg-[#641F32] px-6 py-3 text-[#F8F5EF] hover:bg-[#4d1827] disabled:opacity-50">
          {busy ? 'جارٍ الإنشاء…' : 'إنشاء مناسبة'}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-[#8a1c2c]">{error}</p>}
    </form>
  )
}
