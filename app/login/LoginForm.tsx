'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password })
    if (error) { setError('الإيميل أو كلمة السر غير صحيحة.'); setBusy(false); return }
    const next = new URLSearchParams(window.location.search).get('next') || '/dashboard'
    router.replace(next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard')
    router.refresh()
  }

  const field = 'w-full border border-[#C6A36B] bg-white px-4 py-3 text-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#641F32]'

  return (
    <main className="grid min-h-screen place-items-center bg-[#F8F5EF] px-5 text-[#352A28]" style={{ fontFamily: 'var(--font-body)' }}>
      <form onSubmit={submit} className="w-full max-w-sm border border-[#C6A36B] p-[5px]">
        <div className="border border-[#C6A36B]/50 px-6 py-10">
          <h1 className="text-center text-4xl text-[#641F32]" style={{ fontFamily: 'var(--font-display)' }}>باركود الزواج</h1>
          <p className="mt-2 text-center text-sm text-[#352A28]/70">سجّل الدخول لإدارة مناسبتك</p>
          <label htmlFor="email" className="mt-8 mb-1 block text-sm font-medium">الإيميل</label>
          <input id="email" type="email" dir="ltr" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          <label htmlFor="password" className="mt-4 mb-1 block text-sm font-medium">كلمة السر</label>
          <input id="password" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          {error && <p role="alert" className="mt-3 text-sm text-[#8a1c2c]">{error}</p>}
          <button disabled={busy} className="mt-6 w-full bg-[#641F32] py-3 text-lg text-[#F8F5EF] hover:bg-[#4d1827] disabled:opacity-50">
            {busy ? 'جارٍ الدخول…' : 'دخول'}
          </button>
        </div>
      </form>
    </main>
  )
}
