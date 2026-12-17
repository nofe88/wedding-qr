import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { body, display } from '@/lib/fonts'
import NewEventForm from './NewEventForm'

export default async function Dashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/dashboard')
  const { data: events } = await supabase.from('events').select('id,title,created_at').order('created_at', { ascending: false })

  return (
    <div className={`${display.variable} ${body.variable} min-h-screen bg-[#F8F5EF] text-[#352A28]`} style={{ fontFamily: 'var(--font-body)' }}>
      <header className="bg-[#641F32] px-5 py-8 text-[#F8F5EF] sm:px-10">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-4xl" style={{ fontFamily: 'var(--font-display)' }}>مناسباتي</h1>
        </div>
        <div className="mx-auto mt-6 h-px max-w-3xl bg-[#C6A36B]/60" />
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8 sm:px-10">
        <NewEventForm userId={user.id} />
        {!events?.length ? (
          <p className="mt-10 border border-dashed border-[#C6A36B] p-8 text-center text-[#352A28]/70">لا توجد مناسبات بعد. اكتب اسم مناسبتك أعلاه وابدأ بإضافة المدعوين.</p>
        ) : (
          <ul className="mt-8">
            {events.map((e) => (
              <li key={e.id} className="border-b border-[#C6A36B]/40">
                <Link href={`/dashboard/events/${e.id}/guests`} className="flex items-center justify-between py-4 hover:bg-[#E9DFD1]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#641F32]">
                  <span className="text-2xl" style={{ fontFamily: 'var(--font-display)' }}>{e.title}</span>
                  <span className="text-sm text-[#641F32]">إدارة المدعوين</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
