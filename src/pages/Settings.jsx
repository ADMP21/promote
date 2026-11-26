import { useEffect, useMemo, useState } from 'react'
import { Save, Loader2, AlertCircle, CheckCircle, RotateCcw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { isImageScheduledNow } from '../lib/imageSchedule'
import GlassCard from '../components/GlassCard'
import PageHeader from '../components/PageHeader'
import Toggle from '../components/Toggle'
import { th } from '../i18n/th'
import DisplayPreview from '../components/DisplayPreview'

const TRANSITIONS = [
  { value: 'fade', label: th.settings.transitions.fade },
  { value: 'slide-left', label: th.settings.transitions['slide-left'] },
  { value: 'slide-right', label: th.settings.transitions['slide-right'] },
  { value: 'zoom', label: th.settings.transitions.zoom },
]

const OVERLAY_LEVELS = [
  { value: 0.5, label: 'โปร่งใส' },
  { value: 0.7, label: 'สมดุล' },
  { value: 0.85, label: 'อ่านชัด' },
]

const IMAGE_FIT_OPTIONS = [
  { value: 'ambient', label: 'พอดีภาพ + ฉากหลังเบลอ', desc: 'ไม่ตัดขอบตัวอักษรในโปสเตอร์ (แนะนำ)' },
  { value: 'cover', label: 'ขยายเต็มกรอบ (Cover)', desc: 'ซูมเต็มพื้นที่จอ ตัดขอบส่วนเกินออก' },
]

const TICKER_PRESETS = [
  'บริษัทเชียงใหม่โฟรเซ่นฟู้ดส์ จำกัด — ยินดีต้อนรับแขกผู้มาเยือนทุกท่าน',
  'กรุณาตรวจสอบตารางการใช้ห้องประชุมก่อนเข้าใช้งาน และปิดไฟ-เครื่องปรับอากาศทุกครั้งหลังเลิกประชุม',
  'ขอความร่วมมือสวมบัตรพนักงานและรักษาความสะอาดในพื้นที่ส่วนกลาง',
]

const DEFAULT_SETTINGS = {
  slide_interval: 10,
  transition_effect: 'fade',
  auto_refresh: true,
  fullscreen_mode: true,
  show_header_overlay: true,
  show_footer_ticker: true,
  overlay_opacity: 0.7,
  image_fit: 'ambient',
  ticker_text: th.settings.tickerPlaceholder,
}

export default function Settings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [initialSettings, setInitialSettings] = useState(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [previewImages, setPreviewImages] = useState([])
  const [overlaySupported, setOverlaySupported] = useState(true)
  const [imageFitSupported, setImageFitSupported] = useState(true)

  useEffect(() => {
    fetchSettings()
    supabase
      .from('images')
      .select('*')
      .eq('active', true)
      .order('display_order', { ascending: true })
      .then(({ data }) => {
        const scheduled = (data || []).filter((img) => isImageScheduledNow(img))
        setPreviewImages(scheduled)
      })
  }, [])

  async function fetchSettings() {
    try {
      const { data, error } = await supabase.from('display_settings').select('*').single()
      if (error && error.code !== 'PGRST116') throw error
      if (data) {
        setOverlaySupported(Object.hasOwn(data, 'overlay_opacity'))
        setImageFitSupported(Object.hasOwn(data, 'image_fit'))
        const loaded = {
          slide_interval: data.slide_interval,
          transition_effect: data.transition_effect,
          auto_refresh: data.auto_refresh,
          fullscreen_mode: data.fullscreen_mode,
          show_header_overlay: data.show_header_overlay,
          show_footer_ticker: data.show_footer_ticker,
          overlay_opacity: data.overlay_opacity ?? DEFAULT_SETTINGS.overlay_opacity,
          image_fit: data.image_fit ?? DEFAULT_SETTINGS.image_fit,
          ticker_text: data.ticker_text,
        }
        setSettings(loaded)
        setInitialSettings(loaded)
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  const hasUnsavedChanges = useMemo(
    () =>
      settings.slide_interval !== initialSettings.slide_interval ||
      settings.transition_effect !== initialSettings.transition_effect ||
      settings.auto_refresh !== initialSettings.auto_refresh ||
      settings.fullscreen_mode !== initialSettings.fullscreen_mode ||
      settings.show_header_overlay !== initialSettings.show_header_overlay ||
      settings.show_footer_ticker !== initialSettings.show_footer_ticker ||
      settings.overlay_opacity !== initialSettings.overlay_opacity ||
      settings.image_fit !== initialSettings.image_fit ||
      settings.ticker_text !== initialSettings.ticker_text,
    [settings, initialSettings]
  )

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })

    try {
      const { data: existing } = await supabase.from('display_settings').select('id').single()
      const payload = {
        slide_interval: settings.slide_interval,
        transition_effect: settings.transition_effect,
        auto_refresh: settings.auto_refresh,
        fullscreen_mode: settings.fullscreen_mode,
        show_header_overlay: settings.show_header_overlay,
        show_footer_ticker: settings.show_footer_ticker,
        ticker_text: settings.ticker_text,
        ...(overlaySupported ? { overlay_opacity: settings.overlay_opacity } : {}),
        ...(imageFitSupported ? { image_fit: settings.image_fit } : {}),
      }

      const saveValues = (values) =>
        existing
          ? supabase
              .from('display_settings')
              .update({ ...values, updated_at: new Date().toISOString() })
              .eq('id', existing.id)
          : supabase.from('display_settings').insert(values)

      let { error } = await saveValues(payload)
      let opacitySaved = overlaySupported
      let fitSaved = imageFitSupported

      if (error && /(overlay_opacity|image_fit)/.test(error.message) && /(schema cache|column)/i.test(error.message)) {
        const fallback = { ...payload }
        if (/overlay_opacity/.test(error.message)) {
          delete fallback.overlay_opacity
          opacitySaved = false
          setOverlaySupported(false)
        }
        if (/image_fit/.test(error.message)) {
          delete fallback.image_fit
          fitSaved = false
          setImageFitSupported(false)
        }
        const fallbackResult = await saveValues(fallback)
        error = fallbackResult.error
        if (error && /(overlay_opacity|image_fit)/.test(error.message) && /(schema cache|column)/i.test(error.message)) {
          delete fallback.overlay_opacity
          delete fallback.image_fit
          opacitySaved = false
          fitSaved = false
          setOverlaySupported(false)
          setImageFitSupported(false)
          const secondFallback = await saveValues(fallback)
          error = secondFallback.error
        }
      }
      if (error) throw error

      setInitialSettings(settings)
      setMessage(
        opacitySaved && fitSaved
          ? { type: 'success', text: th.settings.saved }
          : {
              type: 'warning',
              text: 'บันทึกค่าหลักแล้ว แต่ต้องรัน SQL migration (overlay_opacity / image_fit) บน Supabase ก่อนจึงจะบันทึกตัวเลือกภาพ/ความทึบถาวรได้',
            }
      )
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const update = (key, value) => setSettings((prev) => ({ ...prev, [key]: value }))

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-32">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-slate-500">{th.common.loading}</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader title={th.settings.title} subtitle={th.settings.subtitle} />

      {message.text && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-700'
              : message.type === 'warning'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-red-50 text-red-600'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {message.text}
        </div>
      )}

      {hasUnsavedChanges && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-800">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
            มีการแก้ไขที่ยังไม่ได้กดบันทึก
          </span>
          <button
            type="button"
            onClick={() => setSettings(initialSettings)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 shadow-sm ring-1 ring-amber-200 transition-colors hover:bg-amber-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            คืนค่าเดิม
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,380px)]">
        <form onSubmit={handleSave} className="space-y-6">
          <GlassCard title={th.settings.slideshow} subtitle={th.settings.slideshowDesc}>
            <div className="grid gap-8 sm:grid-cols-2">
              <div>
                <div className="mb-3 flex items-baseline justify-between">
                  <label className="text-sm font-semibold text-slate-700">{th.settings.interval}</label>
                  <span className="rounded-full bg-primary/10 px-3 py-0.5 text-sm font-bold text-primary">
                    {settings.slide_interval} {th.settings.seconds}
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={60}
                  value={settings.slide_interval}
                  onChange={(e) => update('slide_interval', Number(e.target.value))}
                  className="w-full"
                />
                <div className="mt-2 flex justify-between text-xs text-slate-400">
                  <span>3 {th.settings.seconds}</span>
                  <span>60 {th.settings.seconds}</span>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {th.settings.transition}
                </label>
                <select
                  value={settings.transition_effect}
                  onChange={(e) => update('transition_effect', e.target.value)}
                  className="input-field"
                >
                  {TRANSITIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200/70 pt-5">
              <p className="mb-2.5 text-sm font-semibold text-slate-700">การจัดวางสัดส่วนภาพโปสเตอร์</p>
              <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="การจัดวางสัดส่วนภาพโปสเตอร์">
                {IMAGE_FIT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => update('image_fit', option.value)}
                    aria-pressed={settings.image_fit === option.value}
                    className={`rounded-xl border px-3.5 py-3 text-left transition-colors ${
                      settings.image_fit === option.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-primary/40'
                    }`}
                  >
                    <p className="text-sm font-semibold">{option.label}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{option.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </GlassCard>

          <GlassCard title={th.settings.displayOptions} subtitle={th.settings.displayOptionsDesc}>
            <div className="space-y-3">
              <Toggle
                checked={settings.auto_refresh}
                onChange={(v) => update('auto_refresh', v)}
                label={th.settings.autoRefresh}
                description="อัปเดตโปสเตอร์เมื่อมีการเปลี่ยนแปลง (สถานะห้องยังอัปเดตเสมอ)"
              />
              <Toggle
                checked={settings.fullscreen_mode}
                onChange={(v) => update('fullscreen_mode', v)}
                label={th.settings.fullscreen}
                description="แสดงปุ่มเปิดเต็มจอบนหน้าจอแสดงผล"
              />
              <Toggle
                checked={settings.show_header_overlay}
                onChange={(v) => update('show_header_overlay', v)}
                label={th.settings.headerOverlay}
                description={th.settings.headerOverlayDesc}
              />
              <Toggle
                checked={settings.show_footer_ticker}
                onChange={(v) => update('show_footer_ticker', v)}
                label={th.settings.footerTicker}
                description={th.settings.footerTickerDesc}
              />
            </div>
          </GlassCard>

          <GlassCard title="ความทึบของแผงทับภาพ" subtitle="ปรับพื้นหลังเวลา สถานะห้อง และแถบข้อความให้เหมาะกับโปสเตอร์">
            {!overlaySupported && (
              <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
                ทดลองดูในภาพตัวอย่างได้ แต่ต้องเพิ่มคอลัมน์ overlay_opacity ใน Supabase ก่อนจึงจะบันทึกค่านี้ได้
              </p>
            )}
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="ความทึบของแผงทับภาพ">
              {OVERLAY_LEVELS.map((level) => (
                <button
                  key={level.value}
                  type="button"
                  onClick={() => update('overlay_opacity', level.value)}
                  aria-pressed={settings.overlay_opacity === level.value}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold transition-colors ${
                    settings.overlay_opacity === level.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-primary/40'
                  }`}
                >
                  {level.label}
                </button>
              ))}
            </div>
          </GlassCard>

          <GlassCard title={th.settings.ticker} subtitle={th.settings.tickerDesc}>
            <textarea
              value={settings.ticker_text}
              onChange={(e) => update('ticker_text', e.target.value)}
              disabled={!settings.show_footer_ticker}
              rows={3}
              className="input-field resize-none"
              placeholder={th.settings.tickerPlaceholder}
            />
            <div className="mt-3 space-y-1.5">
              <p className="text-xs font-medium text-slate-500">ข้อความสำเร็จรูป (คลิกเพื่อใช้งาน):</p>
              <div className="flex flex-wrap gap-2">
                {TICKER_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={!settings.show_footer_ticker}
                    onClick={() => update('ticker_text', preset)}
                    className="max-w-full truncate rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1 text-xs text-slate-600 transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                    title={preset}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </GlassCard>

          <button type="submit" disabled={saving} className="btn-primary px-8 py-3">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {th.settings.saving}
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {th.settings.save}
              </>
            )}
          </button>
        </form>
        <DisplayPreview settings={settings} images={previewImages} />
      </div>
    </div>
  )
}
