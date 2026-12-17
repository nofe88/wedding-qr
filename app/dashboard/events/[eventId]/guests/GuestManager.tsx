'use client'
import { useEffect, useRef, useState } from 'react'
import JSZip from 'jszip'
import type { Guest } from '@/lib/guests'
import { makeCard, qrDataUrl, safeFile, saveBlob } from './qr-card'

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || 'حدث خطأ. حاول مرة أخرى.')
  return json
}

function QrThumb({ token }: { token: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => { qrDataUrl(token, 220).then(setSrc) }, [token])
  return (
    <div className="shrink-0 border border-[#C6A36B] p-[3px]">
      <div className="border border-[#C6A36B]/50 bg-white p-1">
        {src ? <img src={src} alt="" className="h-20 w-20" /> : <div className="h-20 w-20" />}
      </div>
    </div>
  )
}

export default function GuestManager({ eventId, eventTitle, initial }: { eventId: string; eventTitle: string; initial: Guest[] }) {
  const [guests, setGuests] = useState(initial)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [zipping, setZipping] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const font = () => getComputedStyle(root.current!).fontFamily

  async function add(e: React.FormEvent) {
    e.preventDefault()
    const v = name.trim()
    if (!v || busy) return
    setBusy(true); setError(null)
    try {
      const g = await api(`/api/events/${eventId}/guests`, 'POST', { name: v })
      setGuests((l) => [g, ...l]); setName(''); input.current?.focus()
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  async function saveEdit(id: string) {
    const v = editName.trim()
    if (!v) return
    try {
      const r = await api(`/api/guests/${id}`, 'PATCH', { name: v })
      setGuests((l) => l.map((g) => (g.id === id ? { ...g, name: r.name } : g))); setEditing(null); setError(null)
    } catch (err) { setError((err as Error).message) }
  }

  async function remove(g: Guest) {
    if (!confirm(`حذف «${g.name}»؟ سيتوقف رمز QR الخاص به عن العمل.`)) return
    try { await api(`/api/guests/${g.id}`, 'DELETE'); setGuests((l) => l.filter((x) => x.id !== g.id)); setError(null) }
    catch (err) { setError((err as Error).message) }
  }

  async function downloadOne(g: Guest) {
    saveBlob(await makeCard(g.name, g.token, eventTitle, font()), `${safeFile(g.name)}.png`)
  }

  async function downloadAll() {
    setZipping(true)
    try {
      const zip = new JSZip()
      for (const [i, g] of guests.entries()) {
        zip.file(`${String(i + 1).padStart(3, '0')}-${safeFile(g.name)}.png`, await makeCard(g.name, g.token, eventTitle, font()))
      }
      saveBlob(await zip.generateAsync({ type: 'blob' }), `${safeFile(eventTitle)}-qr-codes.zip`)
    } finally { setZipping(false) }
  }

  const arrived = guests.filter((g) => g.checkedInAt).length
  const btn = 'px-3 py-1.5 text-sm border border-[#C6A36B] text-[#641F32] hover:bg-[#E9DFD1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#641F32]'

  return (
    <div ref={root} dir="rtl" className="min-h-screen bg-[#F8F5EF] text-[#352A28]" style={{ fontFamily: 'var(--font-body)' }}>
      <header className="bg-[#641F32] px-5 py-8 text-[#F8F5EF] sm:px-10">
        <div className="mx-auto max-w-3xl">
          <p className="text-sm text-[#C6A36B]">{eventTitle}</p>
          <h1 className="mt-1 text-4xl" style={{ fontFamily: 'var(--font-display)' }}>قائمة المدعوين</h1>
        </div>
        <div className="mx-auto mt-6 h-px max-w-3xl bg-[#C6A36B]/60" />
      </header>

      <main className="mx-auto max-w-3xl px-5 py-8 sm:px-10">
        <form onSubmit={add} className="border border-[#C6A36B] bg-[#E9DFD1]/60 p-4">
          <label htmlFor="guest-name" className="mb-2 block text-sm font-medium">اسم الضيف</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input id="guest-name" ref={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={120}
              placeholder="مثال: عبدالله بن محمد" autoComplete="off"
              className="min-w-0 flex-1 border border-[#C6A36B] bg-white px-4 py-3 text-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#641F32]" />
            <button disabled={busy || !name.trim()} className="bg-[#641F32] px-6 py-3 text-[#F8F5EF] hover:bg-[#4d1827] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#641F32]">
              {busy ? 'جارٍ الإضافة…' : 'إضافة ضيف'}
            </button>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-[#8a1c2c]">{error}</p>}
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <p className="text-sm text-[#352A28]/70">{guests.length} ضيف · حضر {arrived}</p>
            <a href={`/dashboard/events/${eventId}/scanner`} className={btn}>فتح ماسح الدخول</a>
          </div>
          {guests.length > 0 && (
            <button onClick={downloadAll} disabled={zipping} className={btn}>{zipping ? 'جارٍ التجهيز…' : 'تحميل كل الرموز (ZIP)'}</button>
          )}
        </div>

        {guests.length === 0 ? (
          <p className="mt-10 border border-dashed border-[#C6A36B] p-8 text-center text-[#352A28]/70">
            لم تُضف أي ضيف بعد. اكتب اسم أول ضيف وسيُنشأ له رمز QR خاص به.
          </p>
        ) : (
          <ul className="mt-3">
            {guests.map((g) => (
              <li key={g.id} className="flex items-center gap-4 border-b border-[#C6A36B]/40 py-4">
                <QrThumb token={g.token} />
                <div className="min-w-0 flex-1">
                  {editing === g.id ? (
                    <div className="flex flex-wrap gap-2">
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={120} autoFocus
                        onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(g.id); if (e.key === 'Escape') setEditing(null) }}
                        className="min-w-0 flex-1 border border-[#C6A36B] bg-white px-3 py-1.5" aria-label="تعديل اسم الضيف" />
                      <button onClick={() => saveEdit(g.id)} className={btn}>حفظ</button>
                      <button onClick={() => setEditing(null)} className={btn}>إلغاء</button>
                    </div>
                  ) : (
                    <>
                      <p className="truncate text-xl" style={{ fontFamily: 'var(--font-display)' }}>{g.name}</p>
                      <p className={`mt-0.5 text-sm ${g.checkedInAt ? 'text-[#2F6B4F]' : 'text-[#352A28]/60'}`}>
                        {g.checkedInAt ? `حضر ${new Date(g.checkedInAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}` : 'لم يحضر بعد'}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button onClick={() => downloadOne(g)} className={btn}>تحميل الرمز</button>
                        <button onClick={() => { setEditing(g.id); setEditName(g.name) }} className={btn}>تعديل</button>
                        <button onClick={() => remove(g)} className={btn}>حذف</button>
                      </div>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
