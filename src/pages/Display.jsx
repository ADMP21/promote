import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Maximize2,
  Megaphone,
  Minimize2,
  Pause,
  Play,
  Sparkles,
  TreePine,
  UserRound,
  WifiOff,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { supabaseBooking } from '../lib/supabaseBooking'
import { preloadImage, pruneImageCache } from '../lib/preloadImage'
import { computeRoomStatusMap, fetchBookingSnapshot, getRoomDisplayName } from '../lib/roomDisplay'
import { isImageScheduledNow } from '../lib/imageSchedule'
import DisplayClock from '../components/DisplayClock'
import BookingQrBadge from '../components/BookingQrBadge'
import ChristmasOverlay, { HollyCornerSvg, SantaSleighSvg } from '../components/ChristmasOverlay'
import { th } from '../i18n/th'

const TRANSITION_MS = 1000
const CURSOR_IDLE_MS = 3000

const DEFAULT_SETTINGS = {
  slide_interval: 10,
  transition_effect: 'fade',
  auto_refresh: true,
  fullscreen_mode: true,
  show_header_overlay: true,
  show_footer_ticker: true,
  overlay_opacity: 0.7,
  image_fit: 'ambient',
  christmas_theme: true,
  ticker_text: 'บริษัทเชียงใหม่โฟรเซ่นฟู้ดส์ จำกัด',
}

export default function Display() {
  const [rawImages, setRawImages] = useState([])
  const [scheduleNow, setScheduleNow] = useState(() => Date.now())
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [prevIndex, setPrevIndex] = useState(null)
  const [animating, setAnimating] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [bookings, setBookings] = useState([])
  const [rooms, setRooms] = useState([])
  const [roomStatusMap, setRoomStatusMap] = useState({})
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement))
  const [fullscreenError, setFullscreenError] = useState('')
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false))
  const [cursorHidden, setCursorHidden] = useState(false)
  const intervalRef = useRef(null)
  const animationRef = useRef(null)
  const cursorTimerRef = useRef(null)
  const transitionPendingRef = useRef(false)
  const playlistVersionRef = useRef(0)
  const rawImagesRef = useRef([])

  const images = useMemo(
    () => rawImages.filter((img) => isImageScheduledNow(img, scheduleNow)),
    [rawImages, scheduleNow]
  )

  const syncBookingSnapshot = useCallback(async () => {
    const snapshot = await fetchBookingSnapshot()
    setRooms(snapshot.rooms)
    setBookings(snapshot.bookings)
  }, [])

  const fetchImages = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('images')
        .select('*')
        .eq('active', true)
        .order('display_order', { ascending: true })

      if (error) {
        console.error('Failed to fetch images:', error.message)
        return
      }
      if (data) {
        const unchanged =
          rawImagesRef.current.length === data.length &&
          rawImagesRef.current.every(
            (image, index) =>
              image.id === data[index].id &&
              image.image_url === data[index].image_url &&
              image.start_at === data[index].start_at &&
              image.end_at === data[index].end_at
          )
        if (unchanged) return

        rawImagesRef.current = data
        pruneImageCache(data.map((img) => img.image_url))
        playlistVersionRef.current += 1
        transitionPendingRef.current = false
        clearTimeout(animationRef.current)
        setRawImages(data)
        setCurrentIndex(0)
        setPrevIndex(null)
        setAnimating(false)
      }
    } catch (err) {
      console.error('Failed to fetch images:', err)
    }
  }, [])

  const fetchSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('display_settings').select('*').single()
      if (error) {
        if (error.code !== 'PGRST116') {
          console.error('Failed to fetch display settings:', error.message)
        }
        return
      }
      if (data) {
        setSettings({
          slide_interval: data.slide_interval,
          transition_effect: data.transition_effect,
          auto_refresh: data.auto_refresh,
          fullscreen_mode: data.fullscreen_mode,
          show_header_overlay: data.show_header_overlay,
          show_footer_ticker: data.show_footer_ticker,
          overlay_opacity: data.overlay_opacity ?? DEFAULT_SETTINGS.overlay_opacity,
          image_fit: data.image_fit ?? DEFAULT_SETTINGS.image_fit,
          christmas_theme: data.christmas_theme ?? DEFAULT_SETTINGS.christmas_theme,
          ticker_text: data.ticker_text,
        })
      }
    } catch (err) {
      console.error('Failed to fetch display settings:', err)
    }
  }, [])

  useEffect(() => {
    fetchImages()
    fetchSettings()
    syncBookingSnapshot()
  }, [fetchImages, fetchSettings, syncBookingSnapshot])

  useEffect(() => {
    const timer = setInterval(() => setScheduleNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (images.length > 0 && currentIndex >= images.length) {
      setCurrentIndex(0)
      setPrevIndex(null)
      setAnimating(false)
    }
  }, [images.length, currentIndex])

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false)
      fetchImages()
      fetchSettings()
      syncBookingSnapshot()
    }
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [fetchImages, fetchSettings, syncBookingSnapshot])

  useEffect(() => {
    const settingsChannel = supabase
      .channel('display-settings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'display_settings' }, fetchSettings)
      .subscribe()

    const bookingsChannel = supabaseBooking
      .channel('booking-system-bookings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, syncBookingSnapshot)
      .subscribe()

    const roomsChannel = supabaseBooking
      .channel('booking-system-rooms')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, syncBookingSnapshot)
      .subscribe()

    const refreshInterval = setInterval(syncBookingSnapshot, 60_000)

    return () => {
      supabase.removeChannel(settingsChannel)
      supabaseBooking.removeChannel(bookingsChannel)
      supabaseBooking.removeChannel(roomsChannel)
      clearInterval(refreshInterval)
    }
  }, [fetchSettings, syncBookingSnapshot])

  useEffect(() => {
    if (!settings.auto_refresh) return
    fetchImages()
    const imagesChannel = supabase
      .channel('display-images')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'images' }, fetchImages)
      .subscribe()
    const refreshInterval = setInterval(fetchImages, 5 * 60_000)

    return () => {
      supabase.removeChannel(imagesChannel)
      clearInterval(refreshInterval)
    }
  }, [settings.auto_refresh, fetchImages])

  useEffect(() => {
    if (!rooms.length) {
      setRoomStatusMap({})
      return
    }

    const updateStatus = () => {
      setRoomStatusMap(computeRoomStatusMap(rooms, bookings, Date.now()))
    }

    updateStatus()
    const interval = setInterval(updateStatus, 30_000)
    return () => clearInterval(interval)
  }, [rooms, bookings])

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => document.removeEventListener('fullscreenchange', syncFullscreen)
  }, [])

  useEffect(() => {
    if (!settings.fullscreen_mode && document.fullscreenElement === document.documentElement) {
      document.exitFullscreen().catch(() => setFullscreenError('ไม่สามารถออกจากโหมดเต็มจอได้'))
    }
  }, [settings.fullscreen_mode])

  const enterFullscreen = useCallback(async () => {
    setFullscreenError('')
    try {
      await document.documentElement.requestFullscreen()
    } catch {
      setFullscreenError('เปิดเต็มจอไม่สำเร็จ กรุณาอนุญาตโหมดเต็มจอในเบราว์เซอร์')
    }
  }, [])

  const toggleFullscreen = useCallback(async () => {
    setFullscreenError('')
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      setFullscreenError('สลับโหมดเต็มจอไม่สำเร็จ กรุณาอนุญาตโหมดเต็มจอในเบราว์เซอร์')
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    const resetCursorTimer = () => {
      setCursorHidden(false)
      clearTimeout(cursorTimerRef.current)
      cursorTimerRef.current = setTimeout(() => setCursorHidden(true), CURSOR_IDLE_MS)
    }

    resetCursorTimer()
    window.addEventListener('mousemove', resetCursorTimer, { passive: true })
    window.addEventListener('pointerdown', resetCursorTimer, { passive: true })
    return () => {
      clearTimeout(cursorTimerRef.current)
      window.removeEventListener('mousemove', resetCursorTimer)
      window.removeEventListener('pointerdown', resetCursorTimer)
    }
  }, [])

  useEffect(() => {
    if (images.length > 1) {
      preloadImage(images[(currentIndex + 1) % images.length].image_url)
    }
  }, [images, currentIndex])

  useEffect(() => () => {
    playlistVersionRef.current += 1
    clearTimeout(animationRef.current)
  }, [])

  const commitSlideChange = useCallback((targetIndex) => {
    setAnimating(true)
    setPrevIndex(currentIndex)
    setCurrentIndex(targetIndex)
    clearTimeout(animationRef.current)
    animationRef.current = setTimeout(() => {
      setAnimating(false)
      setPrevIndex(null)
      transitionPendingRef.current = false
    }, TRANSITION_MS)
  }, [currentIndex])

  const stepSlide = useCallback(
    async (direction) => {
      if (images.length <= 1 || transitionPendingRef.current) return
      transitionPendingRef.current = true
      const playlistVersion = playlistVersionRef.current

      let targetIndex = null
      for (let offset = 1; offset < images.length; offset++) {
        const candidateIndex = (currentIndex + direction * offset + images.length) % images.length
        const ready = await preloadImage(images[candidateIndex].image_url)
        if (playlistVersion !== playlistVersionRef.current) return
        if (ready) {
          targetIndex = candidateIndex
          break
        }
      }

      if (targetIndex === null) {
        transitionPendingRef.current = false
        return
      }

      commitSlideChange(targetIndex)
    },
    [images, currentIndex, commitSlideChange]
  )

  const goToIndex = useCallback(
    async (targetIndex) => {
      if (targetIndex === currentIndex || images.length <= 1 || transitionPendingRef.current) return
      transitionPendingRef.current = true
      const playlistVersion = playlistVersionRef.current
      const ready = await preloadImage(images[targetIndex].image_url)
      if (playlistVersion !== playlistVersionRef.current) return
      if (!ready) {
        transitionPendingRef.current = false
        return
      }
      commitSlideChange(targetIndex)
    },
    [images, currentIndex, commitSlideChange]
  )

  const goToNext = useCallback(() => stepSlide(1), [stepSlide])
  const goToPrev = useCallback(() => stepSlide(-1), [stepSlide])

  useEffect(() => {
    if (images.length <= 1 || isPaused) return
    clearInterval(intervalRef.current)
    intervalRef.current = setInterval(goToNext, settings.slide_interval * 1000)
    return () => clearInterval(intervalRef.current)
  }, [images.length, settings.slide_interval, isPaused, goToNext])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (event.code === 'ArrowRight') {
        event.preventDefault()
        goToNext()
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault()
        goToPrev()
      } else if (event.code === 'Space') {
        event.preventDefault()
        setIsPaused((prev) => !prev)
      } else if (event.code === 'KeyF') {
        event.preventDefault()
        toggleFullscreen()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goToNext, goToPrev, toggleFullscreen])

  const renderSlide = (image, type) => {
    if (!image) return null
    const transition = settings.transition_effect || 'fade'
    const stateClass = type === 'static' ? '' : `display-slide--${type}`
    const isAmbient = settings.image_fit !== 'cover'

    return (
      <div
        key={`${image.id}-${type === 'exit' ? 'exit' : 'active'}`}
        className={`display-slide display-slide--${transition} ${stateClass}`}
      >
        {isAmbient && (
          <img
            src={image.image_url}
            alt=""
            aria-hidden="true"
            className="display-slide-backdrop"
            draggable={false}
          />
        )}
        <img
          src={image.image_url}
          alt={image.title}
          className={`display-slide-img ${isAmbient ? 'display-slide-img--ambient' : ''} display-slide-img--kenburns ${isPaused ? 'display-slide-img--paused' : ''}`}
          style={{ '--slide-duration': `${Math.max(4, settings.slide_interval)}s` }}
          draggable={false}
        />
      </div>
    )
  }

  const currentImage = images[currentIndex]
  const previousImage = prevIndex !== null ? images[prevIndex] : null
  const hasTicker = settings.show_footer_ticker && settings.ticker_text
  const hasRooms = rooms.length > 0
  const isChristmas = settings.christmas_theme !== false
  const busyCount = rooms.reduce((count, room) => count + (roomStatusMap[room.id]?.isBusy ? 1 : 0), 0)
  const soonCount = rooms.reduce(
    (count, room) => count + (!roomStatusMap[room.id]?.isBusy && roomStatusMap[room.id]?.isStartingSoon ? 1 : 0),
    0
  )
  const freeCount = rooms.length - busyCount - soonCount

  return (
    <div
      className={`display-mode display-poster ${isChristmas ? 'display-theme-christmas' : ''} ${hasTicker ? 'display-has-ticker' : ''} ${hasRooms ? 'display-has-rooms' : ''} ${cursorHidden ? 'display-cursor-hidden' : ''}`}
      style={{ '--display-overlay-opacity': settings.overlay_opacity }}
    >
      <img className="display-brand-background" src="/display-brand-bg.png" alt="" aria-hidden="true" />
      {isChristmas && <ChristmasOverlay />}

      <header className={`display-header ${settings.show_header_overlay ? '' : 'display-header--compact'}`}>
        <div className="display-brand">
          <img src="/cm-logo.png" alt="CM Logo" className="display-logo-img" draggable={false} />
        </div>

        {settings.show_header_overlay && <DisplayClock christmasTheme={isChristmas} />}
      </header>

      {((settings.fullscreen_mode && !isFullscreen) || fullscreenError) && (
        <div className="display-fullscreen-control">
          {settings.fullscreen_mode && !isFullscreen && (
            <button type="button" onClick={enterFullscreen}>
              <Maximize2 aria-hidden="true" /> เปิดเต็มจอ
            </button>
          )}
          {fullscreenError && <p role="alert">{fullscreenError}</p>}
        </div>
      )}

      {(isOffline || images.length > 1 || isPaused) && (
        <div className="display-status-pills">
          {isOffline && (
            <span className="display-offline-pill" role="status">
              <WifiOff aria-hidden="true" />
              ออฟไลน์ — กำลังเชื่อมต่อใหม่
            </span>
          )}
          {isPaused && images.length > 0 && (
            <span className="display-paused-pill">
              <Pause aria-hidden="true" />
              หยุดชั่วคราว
            </span>
          )}
          {images.length > 1 && (
            <div className="display-slide-dots" role="tablist" aria-label="ตัวเลือกสไลด์">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === currentIndex}
                  aria-label={`สไลด์ที่ ${idx + 1}: ${img.title}`}
                  onClick={() => goToIndex(idx)}
                  className={`display-slide-dot ${idx === currentIndex ? 'display-slide-dot--active' : ''}`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className={`display-hud ${cursorHidden ? 'display-hud--hidden' : ''}`} aria-label="ควบคุมหน้าจอ">
        {images.length > 1 && (
          <>
            <button type="button" onClick={goToPrev} title="สไลด์ก่อนหน้า (←)" aria-label="สไลด์ก่อนหน้า">
              <ChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              title={isPaused ? 'เล่นต่อ (Space)' : 'หยุดชั่วคราว (Space)'}
              aria-label={isPaused ? 'เล่นต่อ' : 'หยุดชั่วคราว'}
            >
              {isPaused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            </button>
            <button type="button" onClick={goToNext} title="สไลด์ถัดไป (→)" aria-label="สไลด์ถัดไป">
              <ChevronRight aria-hidden="true" />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'ออกจากเต็มจอ (F)' : 'เปิดเต็มจอ (F)'}
          aria-label={isFullscreen ? 'ออกจากเต็มจอ' : 'เปิดเต็มจอ'}
        >
          {isFullscreen ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
        </button>
      </div>

      <main className="display-stage">
        {images.length === 0 ? (
          <div className="display-empty-state">
            <div className="display-empty-card">
              <img src="/cm-logo.png" alt="CM Logo" className="display-empty-logo" draggable={false} />
              <p className="display-empty-welcome">
                {isChristmas
                  ? 'สุขสันต์เทศกาลคริสต์มาส · บริษัทเชียงใหม่โฟรเซ่นฟู้ดส์ จำกัด'
                  : 'ยินดีต้อนรับสู่ บริษัทเชียงใหม่โฟรเซ่นฟู้ดส์ จำกัด'}
              </p>
              <p className="display-empty-sub">{th.display.noContent}</p>
            </div>
          </div>
        ) : (
          <div className="display-media-frame">
            {animating && renderSlide(previousImage, 'exit')}
            {renderSlide(currentImage, animating ? 'enter' : 'static')}
            {images.length > 1 && (
              <div className="display-slide-progress" aria-hidden="true">
                <div
                  key={`${currentImage?.id}-${currentIndex}-${settings.slide_interval}`}
                  className={`display-slide-progress-bar ${isPaused ? 'display-slide-progress-bar--paused' : ''}`}
                  style={{ '--slide-duration': `${Math.max(2, settings.slide_interval)}s` }}
                />
              </div>
            )}
          </div>
        )}
      </main>

      {hasRooms && (
        <section className="display-rooms" aria-label="สถานะห้องประชุม">
          {isChristmas && (
            <>
              <div className="display-xmas-snowcap" aria-hidden="true" />
              <span className="display-xmas-holly display-xmas-holly--tl" aria-hidden="true">
                <HollyCornerSvg />
              </span>
            </>
          )}

          <div className="display-rooms-header">
            <div className="display-rooms-header-left">
              <span className="display-rooms-title">
                {isChristmas ? <TreePine aria-hidden="true" /> : <Building2 aria-hidden="true" />}
                สถานะห้องประชุม
              </span>
              <div className="display-rooms-summary">
                <span className="display-rooms-summary-item display-rooms-summary-item--free">
                  ว่าง {freeCount}
                </span>
                {soonCount > 0 && (
                  <span className="display-rooms-summary-item display-rooms-summary-item--soon">
                    ใกล้เริ่ม {soonCount}
                  </span>
                )}
                <span className="display-rooms-summary-item display-rooms-summary-item--busy">
                  กำลังใช้งาน {busyCount}
                </span>
              </div>
            </div>
            <BookingQrBadge />
          </div>

          <div className="display-rooms-grid">
            {rooms.map((room) => {
              const status = roomStatusMap[room.id] ?? {
                isBusy: false,
                isStartingSoon: false,
                booking: null,
                nextBooking: null,
              }
              const { isBusy, isStartingSoon, booking, nextBooking } = status
              const cardModifier = isBusy
                ? 'display-room-card--busy'
                : isStartingSoon
                  ? 'display-room-card--soon'
                  : 'display-room-card--free'
              const statusModifier = isBusy
                ? 'display-room-status--busy'
                : isStartingSoon
                  ? 'display-room-status--soon'
                  : 'display-room-status--free'
              const statusLabel = isBusy
                ? 'กำลังใช้งาน'
                : isStartingSoon
                  ? `เริ่มใน ${nextBooking.minutesUntilStart} น.`
                  : 'ว่าง'

              return (
                <article
                  key={room.id || room.name}
                  className={`display-room-card ${cardModifier}`}
                >
                  <div className="display-room-heading">
                    <div className="display-room-title-wrap">
                      <h2 className="display-room-name">{getRoomDisplayName(room.name)}</h2>
                      <div className={`display-room-status ${statusModifier}`}>
                        <span className="display-room-dot" aria-hidden="true" />
                        <span>{statusLabel}</span>
                      </div>
                    </div>
                  </div>

                  {!isBusy && (
                    <div className="display-room-free-info">
                      <p className={`display-room-ready ${isStartingSoon ? 'display-room-ready--soon' : ''}`}>
                        {nextBooking ? `ว่างจนถึง ${nextBooking.time_start}` : 'พร้อมใช้งาน'}
                      </p>
                      {nextBooking?.topic && (
                        <p className="display-room-next">
                          <CalendarClock aria-hidden="true" />
                          <span>ถัดไป: {nextBooking.topic}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {isBusy && booking && (
                    <div className="display-room-details">
                      {booking.topic && (
                        <p><FileText aria-hidden="true" /><span>{booking.topic}</span></p>
                      )}
                      {booking.booked_by && (
                        <p><UserRound aria-hidden="true" /><span>{booking.booked_by}</span></p>
                      )}
                      {(booking.time_start || booking.time_end) && (
                        <p className="display-room-time">
                          <Clock3 aria-hidden="true" />
                          <span>
                            {booking.time_start || ''}{booking.time_start && booking.time_end ? ' – ' : ''}{booking.time_end || ''}
                          </span>
                          {booking.remainingLabel && (
                            <em className="display-room-remaining">{booking.remainingLabel}</em>
                          )}
                        </p>
                      )}
                      <div className="display-room-progress" aria-hidden="true">
                        <div
                          className="display-room-progress-fill"
                          style={{ width: `${booking.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      )}

      {hasTicker && (
        <footer className="display-ticker">
          <div className="display-ticker-badge">
            {isChristmas ? <Sparkles aria-hidden="true" /> : <Megaphone aria-hidden="true" />}
            <span>ประกาศ</span>
          </div>
          <div className="display-ticker-viewport">
            <div className="display-ticker-track">
              <div className="display-ticker-group">
                <span className="display-ticker-item">
                  {isChristmas && (
                    <span className="display-ticker-sleigh" aria-hidden="true">
                      <SantaSleighSvg />
                    </span>
                  )}
                  <span>{settings.ticker_text}</span>
                </span>
                <span className="display-ticker-dot" aria-hidden="true">•</span>
                <span className="display-ticker-item">
                  {isChristmas && (
                    <span className="display-ticker-sleigh" aria-hidden="true">
                      <SantaSleighSvg />
                    </span>
                  )}
                  <span>{settings.ticker_text}</span>
                </span>
                <span className="display-ticker-dot" aria-hidden="true">•</span>
              </div>
              <div className="display-ticker-group" aria-hidden="true">
                <span className="display-ticker-item">
                  {isChristmas && (
                    <span className="display-ticker-sleigh">
                      <SantaSleighSvg />
                    </span>
                  )}
                  <span>{settings.ticker_text}</span>
                </span>
                <span className="display-ticker-dot">•</span>
                <span className="display-ticker-item">
                  {isChristmas && (
                    <span className="display-ticker-sleigh">
                      <SantaSleighSvg />
                    </span>
                  )}
                  <span>{settings.ticker_text}</span>
                </span>
                <span className="display-ticker-dot">•</span>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  )
}
