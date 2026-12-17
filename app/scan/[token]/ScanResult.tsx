'use client'
import { useState } from 'react'

type State = { status: string; guestName: string | null; eventTitle: string | null; checkedInAt: string | null }

export default function ScanResult({ token, initial }: { token: string; initial: State }) {
  const [s, setS] = useState(initial)
  const [busy, setBusy] = useState(false)
  const time = s.checkedInAt ? new Date(s.checkedInAt).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) : ''

  async function confirm() {
    setBusy(true)
    try {
      const res = await fetch('/api/checkin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      setS(await res.json())
    } finally { setBusy(false) }
  }

  const ok = s.status === 'valid' || s.status === 'checked_in'
  const heading: Record<string, string> = {
    valid: 'ضيف مدعو', checked_in: 'تم تسجيل الدخول', already_checked_in: 'تم استخدام هذا الرمز مسبقاً',
    invalid: 'رمز غير صالح', unauthorized: 'سجّل الدخول أولاً', error: 'حدث خطأ',
  }

  return (
    <main dir="rtl" className="grid min-h-screen place-items-center bg-[#F8F5EF] px-5 text-[#352A28]" style={{ fontFamily: 'var(--font-body)' }}>
      <section className="w-full max-w-md border border-[#C6A36B] p-[5px]">
        <div className="border border-[#C6A36B]/50 px-6 py-10 text-center">
          <p className={`text-sm ${ok ? 'text-[#2F6B4F]' : 'text-[#8a1c2c]'}`}>{heading[s.status] ?? heading.error}</p>
          {s.guestName && (
            <>
              <h1 className="mt-4 text-5xl leading-tight text-[#641F32]" style={{ fontFamily: 'var(--font-display)' }}>{s.guestName}</h1>
              {s.eventTitle && <p className="mt-3 text-[#352A28]/70">{s.eventTitle}</p>}
            </>
          )}
          {s.status === 'already_checked_in' && <p className="mt-5 text-sm">سُجّل دخوله في {time}</p>}
          {s.status === 'checked_in' && <p className="mt-5 text-sm">{time}</p>}
          {s.status === 'invalid' && <p className="mt-4 text-sm">هذا الرمز غير موجود أو لا يتبع مناسبتك.</p>}
          {s.status === 'valid' && (
            <button onClick={confirm} disabled={busy} className="mt-8 w-full bg-[#641F32] py-3 text-lg text-[#F8F5EF] hover:bg-[#4d1827] disabled:opacity-50">
              {busy ? 'جارٍ التسجيل…' : 'تأكيد دخول الضيف'}
            </button>
          )}
        </div>
      </section>
    </main>
  )
}
