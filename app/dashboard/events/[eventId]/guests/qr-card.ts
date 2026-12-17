import QRCode from 'qrcode'

export const scanUrl = (token: string) =>
  `${(process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, '')}/scan/${token}`

export const safeFile = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 60) || 'guest'

export function saveBlob(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export const qrDataUrl = (token: string, width: number) =>
  QRCode.toDataURL(scanUrl(token), { width, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#641F32', light: '#FFFFFF' } })

export async function makeCard(name: string, token: string, eventTitle: string, fontFamily: string): Promise<Blob> {
  await document.fonts.ready
  const img = new Image()
  img.src = await qrDataUrl(token, 640)
  await img.decode()
  const W = 800, H = 980
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d')!
  x.fillStyle = '#F8F5EF'; x.fillRect(0, 0, W, H)
  x.strokeStyle = '#C6A36B'; x.lineWidth = 3; x.strokeRect(24, 24, W - 48, H - 48)
  x.strokeRect(34, 34, W - 68, H - 68)
  x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#641F32'
  x.font = `500 34px ${fontFamily}`; x.fillText(eventTitle, W / 2, 110)
  x.fillStyle = '#FFFFFF'; x.fillRect(70, 150, 660, 660); x.drawImage(img, 80, 160, 640, 640)
  let size = 54
  x.fillStyle = '#641F32'
  do { x.font = `600 ${size}px ${fontFamily}`; size -= 2 } while (x.measureText(name).width > W - 140 && size > 24)
  x.fillText(name, W / 2, 890)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'))
}
