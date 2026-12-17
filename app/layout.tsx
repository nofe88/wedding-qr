import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'باركود الزواج', description: 'إدارة المدعوين ورموز QR لدعوات الزواج' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  )
}
