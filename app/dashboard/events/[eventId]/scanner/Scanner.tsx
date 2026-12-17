'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

type Result = { status: string; guestName: string | null; checkedInAt: string | null }

const extractToken = (text: string) => text.match(/\/scan\/([A-Za-z0-9_-]{20,100})/)?.[1] ?? null

const LOOK: Record<string, { bg: string; title: string }> = {
  checked_in: { bg: '#2F6B4F', title: 'تم تسجيل الدخول' },
  already_checked_in: { bg: '#B7791F', title: 'تم استخدام الرمز مسبقاً' },
  invalid: { bg: '#8a1c2c', title: 'رمز غير صالح' },
  unauthorized: { bg: '#8a1c2c', title: 'انتهت الجلسة، سجّل الدخول من جديد' },
  error: { bg: '#8a1c2c', title: 'تعذّر الاتصال، حاول مرة أخرى' },
}

export default function Scanner({ eventId, eventTitle, total, initialArrived }: { eventId: string; eventTitle: string; total: number; initialArrived: number }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const busy = useRef(false)
  const lastToken = useRef<{ token: string; at: number } | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [arrived, setArrived] = useState(initialArrived)
  const [camError, setCamError] = useState(false)

  const show = useCallback((r: Result) => {
    setResult(r)
    if (r.status === 'checked_in') { setArrived((n) => n + 1); navigator.vibrate?.(120) } else navigator.vibrate?.([80, 60, 80])
    setTimeout(() => { setResult(null); busy.current = false }, r.status === 'checked_in' ? 2000 : 3000)
  }, [])

  const onCode = useCallback(async (text: string) => {
    const token = extractToken(text)
    const now = Date.now()
    // ignore the same code while the guest is still holding it up
    if (token && lastToken.current && lastToken.current.token === token && now - lastToken.current.at < 5000) return
    busy.current = true
    if (!token) return show({ status: 'invalid', guestName: null, checkedInAt: null })
    lastToken.current = { token, at: now }
    try {
      const res = await fetch('/api/checkin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      show(await res.json())
    } catch { show({ status: 'error', guestName: null, checkedInAt: null }) }
  }, [show])

  useEffect(() => {
    let stream: MediaStream | null = null, raf = 0, last = 0, stopped = false
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
        const v = videoRef.current!
        v.srcObject = stream
        await v.play()
        const tick = (t: number) => {
          if (stopped) return
          raf = requestAnimationFrame(tick)
          if (busy.current || t - last < 120 || !v.videoWidth) return
          last = t
          const w = Math.min(640, v.videoWidth), h = Math.round((v.videoHeight * w) / v.videoWidth)
          canvas.width = w; canvas.height = h
          ctx.drawImage(v, 0, 0, w, h)
          const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })
          if (code?.data) onCode(code.data)
        }
        raf = requestAnimationFrame(tick)
      } catch { setCamError(true) }
    })()
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()) }
  }, [onCode])

  const look = result ? LOOK[result.status] ?? LOOK.error : null
  const time = result?.checkedInAt ? new Date(result.checkedInAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <main dir="rtl" className="min-h-screen bg-[#F8F5EF] text-[#352A28]" style={{ fontFamily: 'var(--font-body)' }}>
      <header className="bg-[#641F32] px-5 py-6 text-[#F8F5EF]">
        <div className="mx-auto flex max-w-md items-end justify-between">
          <div>
            <p className="text-sm text-[#C6A36B]">{eventTitle}</p>
            <h1 className="text-3xl" style={{ fontFamily: 'var(--font-display)' }}>ماسح الدخول</h1>
          </div>
          <p className="text-left"><span className="text-4xl" style={{ fontFamily: 'var(--font-display)' }}>{arrived}</span><span className="text-sm text-[#C6A36B]"> من {total}</span></p>
        </div>
      </header>

      <div className="mx-auto max-w-md px-5 py-6">
        <div className="relative aspect-square overflow-hidden border border-[#C6A36B] p-[5px]">
          <div className="relative h-full w-full overflow-hidden bg-[#352A28]">
            <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
            {!camError && !result && <div className="pointer-events-none absolute inset-[18%] border-2 border-[#C6A36B]/80" />}
            {camError && (
              <p className="absolute inset-0 grid place-items-center p-6 text-center text-[#F8F5EF]">
                تعذّر تشغيل الكاميرا. اسمح للموقع باستخدام الكاميرا من إعدادات المتصفح، وتأكد أن الرابط يبدأ بـ https.
              </p>
            )}
            {look && (
              <div role="status" aria-live="assertive" className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white" style={{ background: look.bg }}>
                <p className="text-lg">{look.title}</p>
                {result?.guestName && <p className="text-4xl leading-tight" style={{ fontFamily: 'var(--font-display)' }}>{result.guestName}</p>}
                {result?.status === 'already_checked_in' && <p className="text-sm">دخل الساعة {time}</p>}
              </div>
            )}
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-[#352A28]/70">وجّه الكاميرا نحو رمز QR الخاص بالضيف.</p>
        <a href={`/dashboard/events/${eventId}/guests`} className="mt-6 block text-center text-sm text-[#641F32] underline">العودة إلى قائمة المدعوين</a>
      </div>
    </main>
  )
}
