import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle,
  Clock3,
  Copy,
  Images,
  Settings,
  Tv,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { format } from 'date-fns'
import { th as thLocale } from 'date-fns/locale'
import { supabase } from '../lib/supabase'
import { computeRoomStatusMap, fetchBookingSnapshot, getRoomDisplayName } from '../lib/roomDisplay'
import StatCard from '../components/StatCard'
import GlassCard from '../components/GlassCard'
import PageHeader from '../components/PageHeader'
import { th } from '../i18n/th'

export default function Dashboard() {
  const [stats, setStats] = useState({ total: 0, active: 0, lastUpload: null })
  const [bookingState, setBookingState] = useState({
    status: 'loading',
    rooms: [],
    statusMap: {},
  })
  const [loading, setLoading] = useState(true)
  const [copiedUrl, setCopiedUrl] = useState(false)

  useEffect(() => {
    fetchStats()
    loadRoomStatuses()
    const timer = setInterval(loadRoomStatuses, 60_000)
    return () => clearInterval(timer)
  }, [])

  async function fetchStats() {
    try {
      const { data, error } = await supabase
        .from('images')
        .select('id, active, created_at')
        .order('created_at', { ascending: false })

      if (error) throw error

      setStats({
        total: data?.length ?? 0,
        active: data?.filter((img) => img.active).length ?? 0,
        lastUpload: data?.[0]?.created_at ?? null,
      })
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    } finally {
      setLoading(false)
    }
  }

  async function loadRoomStatuses() {
    const snapshot = await fetchBookingSnapshot()
    if (snapshot.error) {
      setBookingState({ status: 'error', rooms: [], statusMap: {} })
      return
    }
    setBookingState({
      status: 'connected',
      rooms: snapshot.rooms,
      statusMap: computeRoomStatusMap(snapshot.rooms, snapshot.bookings),
    })
  }

  const handleCopyDisplayUrl = async () => {
    try {
      const url = `${window.location.origin}/display`
      await navigator.clipboard.writeText(url)
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2500)
    } catch (err) {
      console.error('Failed to copy display URL:', err)
    }
  }

  const lastUploadLabel = loading
    ? '—'
    : stats.lastUpload
      ? format(new Date(stats.lastUpload), 'd MMM yyyy', { locale: thLocale })
      : th.dashboard.noUpload

  return (
    <div className="space-y-8">
      <PageHeader title={th.dashboard.title} subtitle={th.dashboard.subtitle} />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={Images}
          label={th.dashboard.totalImages}
          value={loading ? '—' : stats.total}
          variant="primary"
        />
        <StatCard
          icon={CheckCircle}
          label={th.dashboard.activeImages}
          value={loading ? '—' : stats.active}
          variant="green"
        />
        <StatCard
          icon={Calendar}
          label={th.dashboard.lastUpload}
          value={lastUploadLabel}
          variant="secondary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard title={th.dashboard.quickActions} subtitle={th.dashboard.quickActionsDesc}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link to="/images" className="action-card group">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 transition-transform group-hover:scale-110">
                <Upload className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-800">{th.dashboard.uploadImages}</p>
                <p className="text-xs text-slate-500">{th.dashboard.uploadImagesDesc}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-primary" />
            </Link>
            <Link to="/settings" className="action-card group">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/10 transition-transform group-hover:scale-110">
                <Settings className="h-6 w-6 text-secondary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-800">{th.dashboard.displaySettings}</p>
                <p className="text-xs text-slate-500">{th.dashboard.displaySettingsDesc}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-secondary" />
            </Link>
          </div>
        </GlassCard>

        <GlassCard title={th.dashboard.tvDisplay} subtitle={th.dashboard.tvDisplayDesc}>
          <p className="mb-4 text-sm leading-relaxed text-slate-600">{th.dashboard.tvDisplayHint}</p>

          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-white/70 px-3.5 py-2.5 text-xs font-medium">
            {bookingState.status === 'connected' ? (
              <>
                <Wifi className="h-4 w-4 shrink-0 text-emerald-500" />
                <span className="text-slate-700">
                  เชื่อมต่อระบบจองห้องปกติ ({bookingState.rooms.length} ห้อง)
                </span>
              </>
            ) : bookingState.status === 'error' ? (
              <>
                <WifiOff className="h-4 w-4 shrink-0 text-red-500" />
                <span className="text-red-600">ไม่สามารถเชื่อมต่อระบบจองห้องประชุมได้</span>
              </>
            ) : (
              <span className="text-slate-400">กำลังตรวจสอบการเชื่อมต่อระบบจองห้อง...</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a href="/display" target="_blank" rel="noopener noreferrer" className="btn-primary">
              <Tv className="h-4 w-4" />
              {th.dashboard.openDisplay}
            </a>
            <button type="button" onClick={handleCopyDisplayUrl} className="btn-secondary">
              {copiedUrl ? (
                <>
                  <Check className="h-4 w-4 text-emerald-500" />
                  คัดลอกลิงก์แล้ว
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  คัดลอกลิงก์จอทีวี
                </>
              )}
            </button>
          </div>
        </GlassCard>
      </div>

      {bookingState.status === 'connected' && bookingState.rooms.length > 0 && (
        <GlassCard
          title="สถานะห้องประชุมปัจจุบัน"
          subtitle="ข้อมูลสดจากระบบจองห้องประชุม (อัปเดตทุก 1 นาที)"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {bookingState.rooms.map((room) => {
              const info = bookingState.statusMap[room.id] ?? {
                isBusy: false,
                isStartingSoon: false,
                booking: null,
                nextBooking: null,
              }
              const cardTheme = info.isBusy
                ? 'border-red-200/80 bg-red-50/50'
                : info.isStartingSoon
                  ? 'border-amber-200/80 bg-amber-50/50'
                  : 'border-emerald-200/80 bg-emerald-50/40'
              const badgeTheme = info.isBusy
                ? 'bg-red-100 text-red-700'
                : info.isStartingSoon
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-700'
              const badgeLabel = info.isBusy
                ? 'กำลังใช้งาน'
                : info.isStartingSoon
                  ? `เริ่ม ${info.nextBooking.minutesUntilStart} น.`
                  : 'ว่าง'

              return (
                <div key={room.id} className={`rounded-2xl border p-4 transition-colors ${cardTheme}`}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {getRoomDisplayName(room.name)}
                    </p>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeTheme}`}>
                      {badgeLabel}
                    </span>
                  </div>

                  {info.isBusy && info.booking ? (
                    <div className="space-y-1 text-xs text-slate-600">
                      {info.booking.topic && (
                        <p className="truncate font-medium text-slate-800">{info.booking.topic}</p>
                      )}
                      <p className="flex items-center gap-1 text-slate-500">
                        <Clock3 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {info.booking.time_start} – {info.booking.time_end} ({info.booking.remainingLabel})
                        </span>
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {info.nextBooking
                        ? `ว่างจนถึง ${info.nextBooking.time_start} (${info.nextBooking.topic})`
                        : 'พร้อมใช้งานตลอดวัน'}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </GlassCard>
      )}
    </div>
  )
}
