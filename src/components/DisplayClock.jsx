import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { th as thLocale } from 'date-fns/locale'

export default function DisplayClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let lastMinute = Math.floor(Date.now() / 60_000)
    const timer = setInterval(() => {
      const currentMinute = Math.floor(Date.now() / 60_000)
      if (currentMinute !== lastMinute) {
        lastMinute = currentMinute
        setNow(new Date())
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  return (
    <div className="display-clock">
      <p className="display-clock-date">{format(now, 'EEEE d MMMM yyyy', { locale: thLocale })}</p>
      <p className="display-clock-time">{format(now, 'HH:mm')}</p>
    </div>
  )
}
