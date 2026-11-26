import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

const BOOKING_CALENDAR_URL =
  import.meta.env.VITE_BOOKING_CALENDAR_URL || 'https://bookingroom-cm.vercel.app/calendar'

export default function BookingQrBadge() {
  const [qrSrc, setQrSrc] = useState('')

  useEffect(() => {
    let active = true
    QRCode.toDataURL(BOOKING_CALENDAR_URL, {
      width: 160,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((dataUrl) => {
        if (active) setQrSrc(dataUrl)
      })
      .catch((err) => {
        console.error('Failed to generate booking QR code:', err)
      })

    return () => {
      active = false
    }
  }, [])

  if (!qrSrc) return null

  return (
    <div className="display-qr-badge" title={BOOKING_CALENDAR_URL}>
      <img src={qrSrc} alt="QR สแกนจองห้องประชุม" draggable={false} />
      <div className="display-qr-text">
        <strong>สแกนจองห้อง</strong>
        <span>Booking</span>
      </div>
    </div>
  )
}
