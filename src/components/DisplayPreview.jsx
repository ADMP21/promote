import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { th as thLocale } from 'date-fns/locale'
import { Monitor, Smartphone } from 'lucide-react'
import { preloadImage } from '../lib/preloadImage'
import { computeRoomStatusMap, fetchBookingSnapshot, getRoomDisplayName } from '../lib/roomDisplay'

export default function DisplayPreview({ settings, images }) {
  const [index, setIndex] = useState(0)
  const [previousIndex, setPreviousIndex] = useState(null)
  const [animating, setAnimating] = useState(false)
  const [orientation, setOrientation] = useState('portrait')
  const [liveRooms, setLiveRooms] = useState([])
  const [roomStatusMap, setRoomStatusMap] = useState({})

  const image = images[index % images.length]
  const previousImage = previousIndex === null ? null : images[previousIndex % images.length]
  const isAmbient = settings.image_fit !== 'cover'
  const isChristmas = settings.christmas_theme !== false

  useEffect(() => {
    let active = true
    fetchBookingSnapshot().then((snapshot) => {
      if (!active) return
      setLiveRooms(snapshot.rooms)
      setRoomStatusMap(computeRoomStatusMap(snapshot.rooms, snapshot.bookings))
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (images.length < 2) return
    let cancelled = false
    let pending = false
    const timer = setInterval(async () => {
      if (pending) return
      pending = true
      const nextIndex = (index + 1) % images.length
      const ready = await preloadImage(images[nextIndex].image_url)
      if (!cancelled && ready) {
        setPreviousIndex(index)
        setIndex(nextIndex)
        setAnimating(true)
      }
      pending = false
    }, settings.slide_interval * 1000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [images, index, settings.slide_interval])

  useEffect(() => {
    if (!animating) return
    const timer = setTimeout(() => {
      setAnimating(false)
      setPreviousIndex(null)
    }, 1000)
    return () => clearTimeout(timer)
  }, [animating, index])

  const previewRooms = liveRooms.slice(0, 4).map((room) => {
    const status = roomStatusMap[room.id]
    return {
      id: room.id,
      name: getRoomDisplayName(room.name),
      isBusy: Boolean(status?.isBusy),
      isStartingSoon: Boolean(!status?.isBusy && status?.isStartingSoon),
      minutesUntilStart: status?.nextBooking?.minutesUntilStart,
    }
  })

  return (
    <aside className="glass-card rounded-3xl p-5 xl:sticky xl:top-28">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold text-slate-800">
            {orientation === 'portrait' ? 'ตัวอย่างจอแนวตั้ง 9:16' : 'ตัวอย่างจอแนวนอน 16:9'}
          </h2>
          <p className="text-xs text-slate-500">แสดงผลตามค่าที่เลือก ก่อนกดบันทึก</p>
        </div>

        <div className="inline-flex rounded-xl bg-white/80 p-1 ring-1 ring-slate-200/80" role="group" aria-label="สัดส่วนตัวอย่างจอ">
          <button
            type="button"
            onClick={() => setOrientation('portrait')}
            aria-pressed={orientation === 'portrait'}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              orientation === 'portrait' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:text-primary'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            9:16
          </button>
          <button
            type="button"
            onClick={() => setOrientation('landscape')}
            aria-pressed={orientation === 'landscape'}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              orientation === 'landscape' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:text-primary'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            16:9
          </button>
        </div>
      </div>

      <div
        className={`settings-preview ${orientation === 'landscape' ? 'settings-preview--landscape' : ''} ${isChristmas ? 'settings-preview--christmas' : ''}`}
        style={{ '--display-overlay-opacity': settings.overlay_opacity }}
      >
        <img className="settings-preview-brand-background" src="/display-brand-bg.png" alt="" />
        {image ? (
          <>
            {isAmbient && (
              <img
                className="settings-preview-backdrop"
                src={image.image_url}
                alt=""
                aria-hidden="true"
              />
            )}
            {animating && previousImage && (
              <img
                key={previousImage.id}
                className={`settings-preview-image ${isAmbient ? 'settings-preview-image--ambient' : ''}`}
                src={previousImage.image_url}
                alt=""
                aria-hidden="true"
              />
            )}
            <img
              key={image.id}
              className={`settings-preview-image ${isAmbient ? 'settings-preview-image--ambient' : ''} ${animating ? `settings-preview-image--${settings.transition_effect}` : ''}`}
              src={image.image_url}
              alt={image.title || 'ภาพโปสเตอร์ตัวอย่าง'}
            />
          </>
        ) : (
          <div className="settings-preview-empty">ยังไม่มีโปสเตอร์ที่เปิดใช้งาน</div>
        )}
        <div className="settings-preview-header">
          <img src="/cm-logo.png" alt="CM" />
          {settings.show_header_overlay && (
            <div className="settings-preview-clock">
              <span>{format(new Date(), 'EEE d MMM yyyy', { locale: thLocale })}</span>
              <strong>{format(new Date(), 'HH:mm')}</strong>
            </div>
          )}
        </div>
        <div className={`settings-preview-rooms ${settings.show_footer_ticker && settings.ticker_text ? 'settings-preview-rooms--ticker' : ''}`}>
          {previewRooms.length > 0 ? (
            previewRooms.map((room) => (
              <div key={room.id}>
                <span className="truncate">{room.name}</span>
                <strong
                  className={
                    room.isBusy
                      ? 'settings-preview-badge--busy'
                      : room.isStartingSoon
                        ? 'settings-preview-badge--soon'
                        : ''
                  }
                >
                  ● {room.isBusy ? 'กำลังใช้งาน' : room.isStartingSoon ? `เริ่ม ${room.minutesUntilStart} น.` : 'ว่าง'}
                </strong>
              </div>
            ))
          ) : (
            <>
              <div><span>ห้องประชุม</span><strong>● ว่าง</strong></div>
              <div><span>สถานะจากเว็บจอง</span><strong>● ว่าง</strong></div>
            </>
          )}
        </div>
        {settings.show_footer_ticker && settings.ticker_text && (
          <div className="settings-preview-ticker">
            <span>
              {isChristmas ? '🦌🛷 ' : ''}
              {settings.ticker_text}
            </span>
          </div>
        )}
      </div>
      <p className="mt-3 text-xs text-slate-500">
        {previewRooms.length > 0
          ? 'แสดงสถานะห้องจริงจากระบบจองห้องประชุม'
          : 'ชื่อและสถานะห้องในภาพนี้เป็นตัวอย่าง จอจริงดึงข้อมูลจากเว็บจอง'}
      </p>
    </aside>
  )
}
