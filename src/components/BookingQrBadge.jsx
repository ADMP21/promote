import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

const BOOKING_CALENDAR_URL =
  import.meta.env.VITE_BOOKING_CALENDAR_URL || 'https://bookingroom-cm.vercel.app/calendar'

export default function BookingQrBadge() {
  const [qrSrc, setQrSrc] = useState('')

  useEffect(() => {
    let active = true
    QRCode.toString(BOOKING_CALENDAR_URL, {
      type: 'svg',
      margin: 4,
      errorCorrectionLevel: 'L',
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((svg) => {
        if (active) {
          setQrSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
        }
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
      <div className="display-qr-frame">
        <img src={qrSrc} alt="QR สแกนจองห้องประชุม" draggable={false} />
      </div>
      <div className="display-qr-text">
        <strong>สแกนจองห้อง</strong>
        <span>bookingroom-cm</span>
      </div>
    </div>
  )
}
