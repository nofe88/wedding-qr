import { Amiri, IBM_Plex_Sans_Arabic } from 'next/font/google'
export const display = Amiri({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-display' })
export const body = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600'], variable: '--font-body' })
