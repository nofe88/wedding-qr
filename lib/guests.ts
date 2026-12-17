export type Guest = { id: string; name: string; token: string; checkedInAt: string | null }

export function cleanName(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.replace(/\s+/g, ' ').trim()
  return s.length >= 1 && s.length <= 120 ? s : null
}

// PostgREST returns the one-to-one embed as an object (or an array in some setups)
export function mapGuestRow(r: any): Guest {
  const t = Array.isArray(r.guest_qr_tokens) ? r.guest_qr_tokens[0] : r.guest_qr_tokens
  return { id: r.id, name: r.name, token: t?.token ?? '', checkedInAt: r.checked_in_at ?? null }
}
