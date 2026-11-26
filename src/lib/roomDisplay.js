import { supabaseBooking } from './supabaseBooking'

export const SOON_THRESHOLD_MINUTES = 15

export const ROOM_NAME_MAP = {
  'ห้องประชุมชั้นล่าง': 'ห้อง CONFERENCE',
}

export function getRoomDisplayName(name) {
  const trimmed = (name || '').trim()
  return ROOM_NAME_MAP[trimmed] || name
}

export function formatBangkokTime(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleTimeString('th-TH', {
    timeZone: 'Asia/Bangkok',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function formatRemainingTime(minutes) {
  if (minutes < 60) return `เหลือ ${minutes} นาที`
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return mins > 0 ? `เหลือ ${hours} ชม. ${mins} นาที` : `เหลือ ${hours} ชม.`
}

export function computeRoomStatusMap(rooms = [], bookings = [], nowMs = Date.now()) {
  const map = {}

  rooms.forEach((room) => {
    const roomBookings = bookings.filter((b) => b.room_id === room.id)

    const activeBooking = roomBookings.find((b) => {
      const startMs = new Date(b.start_time).getTime()
      const endMs = new Date(b.end_time).getTime()
      return Number.isFinite(startMs) && Number.isFinite(endMs) && nowMs >= startMs && nowMs <= endMs
    })

    const nextBooking = roomBookings.find((b) => {
      const startMs = new Date(b.start_time).getTime()
      return Number.isFinite(startMs) && startMs > nowMs
    })

    let bookingDetails = null
    if (activeBooking) {
      const startMs = new Date(activeBooking.start_time).getTime()
      const endMs = new Date(activeBooking.end_time).getTime()
      const durationMs = Math.max(1, endMs - startMs)
      const progressPercent = Math.min(100, Math.max(0, Math.round(((nowMs - startMs) / durationMs) * 100)))
      const remainingMinutes = Math.max(1, Math.ceil((endMs - nowMs) / 60_000))

      bookingDetails = {
        topic: activeBooking.title,
        booked_by: activeBooking.organizer,
        time_start: formatBangkokTime(activeBooking.start_time),
        time_end: formatBangkokTime(activeBooking.end_time),
        progressPercent,
        remainingLabel: formatRemainingTime(remainingMinutes),
      }
    }

    let nextBookingInfo = null
    let isStartingSoon = false
    if (!activeBooking && nextBooking) {
      const nextStartMs = new Date(nextBooking.start_time).getTime()
      const minutesUntilStart = Math.max(1, Math.ceil((nextStartMs - nowMs) / 60_000))
      isStartingSoon = minutesUntilStart <= SOON_THRESHOLD_MINUTES
      nextBookingInfo = {
        topic: nextBooking.title,
        time_start: formatBangkokTime(nextBooking.start_time),
        minutesUntilStart,
      }
    }

    map[room.id] = {
      isBusy: Boolean(activeBooking),
      isStartingSoon,
      booking: bookingDetails,
      nextBooking: nextBookingInfo,
    }
  })

  return map
}

export async function fetchBookingSnapshot() {
  try {
    const now = new Date()
    const bangkokDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now)

    const todayStartUTC = new Date(`${bangkokDate}T00:00:00+07:00`).toISOString()
    const todayEndUTC = new Date(`${bangkokDate}T23:59:59+07:00`).toISOString()

    const [roomsRes, bookingsRes] = await Promise.all([
      supabaseBooking
        .from('rooms')
        .select('id, name, floor, location, color')
        .order('name'),
      supabaseBooking
        .from('bookings')
        .select('id, title, organizer, start_time, end_time, room_id')
        .gte('end_time', todayStartUTC)
        .lte('start_time', todayEndUTC)
        .order('start_time', { ascending: true }),
    ])

    if (roomsRes.error) {
      console.error('Failed to fetch rooms:', roomsRes.error.message)
    }
    if (bookingsRes.error) {
      console.error('Failed to fetch bookings:', bookingsRes.error.message)
    }

    return {
      rooms: roomsRes.data ?? [],
      bookings: bookingsRes.data ?? [],
      error: roomsRes.error || bookingsRes.error || null,
    }
  } catch (err) {
    console.error('Failed to fetch booking snapshot:', err)
    return { rooms: [], bookings: [], error: err }
  }
}
