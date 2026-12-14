import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { th as thLocale } from 'date-fns/locale'
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Snowflake, Sun } from 'lucide-react'

const CHIANG_MAI_WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=18.7883&longitude=98.9853&current=temperature_2m,weather_code&timezone=Asia%2FBangkok'

function getBangkokHour(date) {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Bangkok',
    hour: 'numeric',
    hour12: false,
  }).format(date)
  return Number(hourStr) % 24
}

function getThaiGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'สวัสดีตอนเช้า'
  if (hour >= 12 && hour <= 16) return 'สวัสดีตอนบ่าย'
  if (hour >= 17 && hour <= 20) return 'สวัสดีตอนเย็น'
  return 'สวัสดีตอนค่ำ'
}

function getHolidayCountdownLabel(date) {
  const bangkokYmd = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
  const [year, month, day] = bangkokYmd.split('-').map(Number)

  if (month === 12) {
    if (day < 25) return `อีก ${25 - day} วันถึงคริสต์มาส`
    if (day === 25) return 'สุขสันต์วันคริสต์มาส!'
    return `อีก ${32 - day} วันสู่ปีใหม่ ${year + 1}`
  }
  if (month === 1 && day <= 7) {
    return `สวัสดีปีใหม่ ${year}!`
  }
  return 'Merry Christmas'
}

function getWeatherMeta(code) {
  if (code === 0) return { Icon: Sun, label: 'แจ่มใส' }
  if (code === 1 || code === 2) return { Icon: CloudSun, label: 'มีเมฆบางส่วน' }
  if (code === 3) return { Icon: Cloud, label: 'มีเมฆมาก' }
  if (code === 45 || code === 48) return { Icon: CloudFog, label: 'หมอก' }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { Icon: CloudRain, label: 'ฝนตก' }
  if (code >= 95) return { Icon: CloudLightning, label: 'ฝนฟ้าคะนอง' }
  return { Icon: CloudSun, label: 'เชียงใหม่' }
}

export default function DisplayClock({ christmasTheme = false }) {
  const [now, setNow] = useState(() => new Date())
  const [weather, setWeather] = useState(null)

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

  useEffect(() => {
    let active = true

    const loadWeather = async () => {
      try {
        const res = await fetch(CHIANG_MAI_WEATHER_URL)
        if (!res.ok) return
        const data = await res.json()
        const temp = data?.current?.temperature_2m
        const code = data?.current?.weather_code
        if (active && typeof temp === 'number') {
          setWeather({ temp: Math.round(temp), code })
        }
      } catch {
        // Silently hide weather chip when offline or blocked
      }
    }

    loadWeather()
    const interval = setInterval(loadWeather, 30 * 60_000)
    window.addEventListener('online', loadWeather)

    return () => {
      active = false
      clearInterval(interval)
      window.removeEventListener('online', loadWeather)
    }
  }, [])

  const hours = format(now, 'HH')
  const minutes = format(now, 'mm')
  const greeting = getThaiGreeting(getBangkokHour(now))
  const holidayLabel = christmasTheme ? getHolidayCountdownLabel(now) : null
  const weatherMeta = weather ? getWeatherMeta(weather.code) : null

  return (
    <div className="display-clock">
      <div className="display-clock-meta">
        {holidayLabel && (
          <span className="display-clock-xmas">
            <Snowflake aria-hidden="true" />
            {holidayLabel}
          </span>
        )}
        <span className="display-clock-greeting">{greeting}</span>
        {weatherMeta && (
          <span className="display-clock-weather" title={weatherMeta.label}>
            <weatherMeta.Icon aria-hidden="true" />
            <span>{weather.temp}°C · เชียงใหม่</span>
          </span>
        )}
      </div>
      <p className="display-clock-date">{format(now, 'EEEE d MMMM yyyy', { locale: thLocale })}</p>
      <p className="display-clock-time" aria-label={`${hours}:${minutes}`}>
        <span>{hours}</span>
        <span className="display-clock-colon" aria-hidden="true">:</span>
        <span>{minutes}</span>
      </p>
    </div>
  )
}
