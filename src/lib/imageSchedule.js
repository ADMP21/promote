import { format } from 'date-fns'
import { th as thLocale } from 'date-fns/locale'

export function isImageScheduledNow(image, nowMs = Date.now()) {
  if (!image) return false
  if (image.start_at) {
    const startMs = new Date(image.start_at).getTime()
    if (Number.isFinite(startMs) && nowMs < startMs) return false
  }
  if (image.end_at) {
    const endMs = new Date(image.end_at).getTime()
    if (Number.isFinite(endMs) && nowMs > endMs) return false
  }
  return true
}

export function getImageScheduleState(image, nowMs = Date.now()) {
  if (!image?.start_at && !image?.end_at) return 'none'

  const startMs = image.start_at ? new Date(image.start_at).getTime() : null
  const endMs = image.end_at ? new Date(image.end_at).getTime() : null

  if (endMs && Number.isFinite(endMs) && nowMs > endMs) return 'expired'
  if (startMs && Number.isFinite(startMs) && nowMs < startMs) return 'upcoming'
  return 'active'
}

export function toDatetimeLocalValue(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromDatetimeLocalValue(localValue) {
  if (!localValue) return null
  const date = new Date(localValue)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function formatScheduleShort(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return format(date, 'd MMM HH:mm', { locale: thLocale })
}
