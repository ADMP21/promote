import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { supabase, STORAGE_BUCKET } from '../lib/supabase'
import {
  formatScheduleShort,
  fromDatetimeLocalValue,
  getImageScheduleState,
  toDatetimeLocalValue,
} from '../lib/imageSchedule'
import GlassCard from '../components/GlassCard'
import UploadZone from '../components/UploadZone'
import ImageCard from '../components/ImageCard'
import PageHeader from '../components/PageHeader'
import { th } from '../i18n/th'
import { IMAGE_UPLOAD_LIMITS, optimizeImage } from '../lib/optimizeImage'

const FILTER_TABS = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'active', label: 'กำลังแสดงผล' },
  { key: 'inactive', label: 'ปิดใช้งาน' },
]

export default function Images() {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const [toast, setToast] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [previewImage, setPreviewImage] = useState(null)
  const [editTarget, setEditTarget] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editStartAt, setEditStartAt] = useState('')
  const [editEndAt, setEditEndAt] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [scheduleSupported, setScheduleSupported] = useState(true)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const showToast = useCallback((message) => {
    setToast(message)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!deleteTarget && !previewImage && !editTarget) return
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (previewImage) {
        setPreviewImage(null)
      } else if (editTarget && !savingEdit) {
        setEditTarget(null)
      } else if (deleteTarget && !deleting) {
        setDeleteTarget(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deleteTarget, deleting, previewImage, editTarget, savingEdit])

  const fetchImages = useCallback(async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('images')
        .select('*')
        .order('display_order', { ascending: true })

      if (fetchError) throw fetchError
      const list = data ?? []
      if (list.length > 0) {
        setScheduleSupported(Object.hasOwn(list[0], 'start_at') && Object.hasOwn(list[0], 'end_at'))
      }
      setImages(list)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchImages()
  }, [fetchImages])

  const handleUpload = async (files) => {
    setUploading(true)
    setError('')
    setUploadProgress({ current: 0, total: files.length })
    try {
      const remainingSlots = IMAGE_UPLOAD_LIMITS.maxImages - images.length
      if (remainingSlots <= 0) {
        throw new Error(`อัปโหลดได้สูงสุด ${IMAGE_UPLOAD_LIMITS.maxImages} รูป กรุณาลบรูปเก่าก่อน`)
      }
      if (files.length > remainingSlots) {
        throw new Error(`เหลือพื้นที่สำหรับอัปโหลดอีก ${remainingSlots} รูปเท่านั้น`)
      }

      const maxOrder = images.reduce((max, img) => Math.max(max, img.display_order), 0)

      for (let i = 0; i < files.length; i++) {
        setUploadProgress({ current: i + 1, total: files.length })
        const file = files[i]
        const optimizedFile = await optimizeImage(file)
        const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.webp`
        const title = file.name.replace(/\.[^/.]+$/, '')

        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(filename, optimizedFile, { cacheControl: '31536000', upsert: false })

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filename)

        const { error: insertError } = await supabase.from('images').insert({
          title,
          filename,
          image_url: urlData.publicUrl,
          active: true,
          display_order: maxOrder + i + 1,
        })

        if (insertError) {
          await supabase.storage.from(STORAGE_BUCKET).remove([filename])
          throw insertError
        }
      }

      await fetchImages()
      showToast(`อัปโหลดสำเร็จ ${files.length} รูป`)
    } catch (err) {
      setError(err.message || th.images.uploadFailed)
    } finally {
      setUploading(false)
      setUploadProgress(null)
    }
  }

  const handleToggle = async (image) => {
    const { error: updateError } = await supabase
      .from('images')
      .update({ active: !image.active })
      .eq('id', image.id)

    if (updateError) {
      setError(updateError.message)
      return
    }
    setImages((prev) =>
      prev.map((img) => (img.id === image.id ? { ...img, active: !img.active } : img))
    )
    showToast(!image.active ? 'เปิดการแสดงผลรูปภาพแล้ว' : 'ปิดการแสดงผลรูปภาพแล้ว')
  }

  const openEditModal = (image) => {
    setEditTarget(image)
    setEditTitle(image.title || '')
    setEditStartAt(toDatetimeLocalValue(image.start_at))
    setEditEndAt(toDatetimeLocalValue(image.end_at))
    setError('')
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editTarget) return

    const trimmedTitle = editTitle.trim()
    if (!trimmedTitle) {
      setError('กรุณาระบุชื่อรูปภาพ')
      return
    }

    const startIso = fromDatetimeLocalValue(editStartAt)
    const endIso = fromDatetimeLocalValue(editEndAt)
    if (startIso && endIso && new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      setError('วันเวลาสิ้นสุดต้องอยู่หลังวันเวลาเริ่มต้น')
      return
    }

    setSavingEdit(true)
    setError('')
    try {
      const payload = scheduleSupported
        ? { title: trimmedTitle, start_at: startIso, end_at: endIso }
        : { title: trimmedTitle }

      let { error: updateError } = await supabase
        .from('images')
        .update(payload)
        .eq('id', editTarget.id)

      let savedSchedule = scheduleSupported
      if (updateError && /(start_at|end_at)/i.test(updateError.message) && /(schema cache|column)/i.test(updateError.message)) {
        const fallbackRes = await supabase
          .from('images')
          .update({ title: trimmedTitle })
          .eq('id', editTarget.id)
        updateError = fallbackRes.error
        savedSchedule = false
        setScheduleSupported(false)
      }

      if (updateError) throw updateError

      setImages((prev) =>
        prev.map((img) =>
          img.id === editTarget.id
            ? {
                ...img,
                title: trimmedTitle,
                ...(savedSchedule ? { start_at: startIso, end_at: endIso } : {}),
              }
            : img
        )
      )

      if (!savedSchedule && (startIso || endIso)) {
        setWarning('บันทึกชื่อรูปแล้ว แต่ยังบันทึกเวลาแสดงไม่ได้: กรุณารันไฟล์ SQL supabase/migrations/20261126_add_image_schedule.sql ใน Supabase ก่อน')
      } else {
        showToast('บันทึกข้อมูลรูปภาพเรียบร้อยแล้ว')
      }

      setEditTarget(null)
    } catch (err) {
      setError(err.message || 'บันทึกข้อมูลไม่สำเร็จ')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      const { error: removeError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([deleteTarget.filename])
      if (removeError) throw removeError
      const { error: deleteError } = await supabase.from('images').delete().eq('id', deleteTarget.id)
      if (deleteError) throw deleteError
      setImages((prev) => prev.filter((img) => img.id !== deleteTarget.id))
      showToast(`ลบรูป "${deleteTarget.title}" เรียบร้อยแล้ว`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  const canReorder = search.trim() === '' && statusFilter === 'all'

  const handleDragEnd = async (event) => {
    if (!canReorder) return
    const { active, over } = event
    if (!over || active.id === over.id) return

    const previousImages = images
    const oldIndex = images.findIndex((img) => img.id === active.id)
    const newIndex = images.findIndex((img) => img.id === over.id)
    const reordered = arrayMove(images, oldIndex, newIndex)
    setImages(reordered)

    try {
      const results = await Promise.all(
        reordered.map((img, i) =>
          supabase
            .from('images')
            .update({ display_order: i + 1 })
            .eq('id', img.id)
        )
      )
      const failed = results.find((res) => res.error)
      if (failed?.error) throw failed.error
      showToast('บันทึกลำดับการแสดงผลเรียบร้อยแล้ว')
    } catch (err) {
      setImages(previousImages)
      setError(err.message || 'บันทึกลำดับไม่สำเร็จ')
    }
  }

  const counts = useMemo(
    () => ({
      all: images.length,
      active: images.filter((img) => img.active).length,
      inactive: images.filter((img) => !img.active).length,
    }),
    [images]
  )

  const orderIndexMap = useMemo(() => {
    const map = new Map()
    images.forEach((img, idx) => map.set(img.id, idx + 1))
    return map
  }, [images])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return images.filter((img) => {
      if (statusFilter === 'active' && !img.active) return false
      if (statusFilter === 'inactive' && img.active) return false
      if (!query) return true
      return (
        img.title.toLowerCase().includes(query) ||
        img.filename.toLowerCase().includes(query)
      )
    })
  }, [images, search, statusFilter])

  const previewScheduleState = previewImage ? getImageScheduleState(previewImage) : 'none'

  return (
    <div className="space-y-8">
      <PageHeader title={th.images.title} subtitle={th.images.subtitle} />

      {toast && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-50 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-white/95 px-4 py-3 text-sm font-medium text-emerald-700 shadow-lg backdrop-blur-md"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast('')}
            className="ml-1 text-emerald-400 hover:text-emerald-600"
            aria-label="ปิดการแจ้งเตือน"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError('')} className="btn-icon text-red-400 hover:text-red-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {warning && (
        <div className="flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
          <span className="flex-1">{warning}</span>
          <button type="button" onClick={() => setWarning('')} className="btn-icon text-amber-500 hover:text-amber-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <GlassCard title={th.images.upload} subtitle={th.images.uploadDesc}>
        <UploadZone
          onUpload={handleUpload}
          onReject={setError}
          uploading={uploading}
          remainingSlots={Math.max(0, IMAGE_UPLOAD_LIMITS.maxImages - images.length)}
        />
        {uploadProgress && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600">
              <span>กำลังปรับขนาดและอัปโหลดรูปภาพ...</span>
              <span>
                {uploadProgress.current} / {uploadProgress.total}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
                style={{ width: `${Math.round((uploadProgress.current / uploadProgress.total) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </GlassCard>

      <GlassCard
        title={th.images.library}
        subtitle={th.images.total(images.length)}
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="inline-flex rounded-xl bg-white/70 p-1 ring-1 ring-slate-200/70" role="tablist" aria-label="กรองสถานะรูปภาพ">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    statusFilter === tab.key
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-slate-600 hover:text-primary'
                  }`}
                >
                  {tab.label} ({counts[tab.key]})
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-auto">
              <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={th.images.search}
                className="input-field w-full pl-10 sm:w-52"
              />
            </div>
          </div>
        }
      >
        {!canReorder && filtered.length > 0 && (
          <p className="mb-4 text-xs text-slate-500">
            * เลือกแท็บ &quot;ทั้งหมด&quot; และล้างช่องค้นหาเมื่อต้องการลากจัดลำดับรูปภาพ
          </p>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-slate-500">{th.common.loading}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <Search className="h-7 w-7 text-slate-300" />
            </div>
            <p className="text-sm text-slate-500">
              {search || statusFilter !== 'all' ? th.images.noMatch : th.images.empty}
            </p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={filtered.map((img) => img.id)} strategy={rectSortingStrategy}>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((image) => (
                  <ImageCard
                    key={image.id}
                    image={image}
                    orderNumber={orderIndexMap.get(image.id)}
                    canReorder={canReorder}
                    onToggle={handleToggle}
                    onDelete={setDeleteTarget}
                    onPreview={setPreviewImage}
                    onEdit={openEditModal}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </GlassCard>

      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={previewImage.title}
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/20 bg-slate-900/95 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 text-white">
              <div className="min-w-0">
                <p className="truncate text-base font-bold">
                  #{orderIndexMap.get(previewImage.id)} · {previewImage.title}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {previewImage.active ? 'กำลังแสดงผล' : 'ปิดใช้งาน'}
                  {previewScheduleState !== 'none' &&
                    ` · ${previewImage.start_at ? `เริ่ม ${formatScheduleShort(previewImage.start_at)}` : 'เริ่มทันที'}${previewImage.end_at ? ` ถึง ${formatScheduleShort(previewImage.end_at)}` : ''}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
                aria-label="ปิดหน้าต่างดูภาพ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-hidden bg-black/50 p-4">
              <img
                src={previewImage.image_url}
                alt={previewImage.title}
                className="max-h-[76vh] w-auto max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-modal-title"
          onClick={() => !savingEdit && setEditTarget(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            className="glass-card w-full max-w-md rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Pencil className="h-5 w-5" />
              </div>
              <div>
                <h3 id="edit-modal-title" className="text-base font-bold text-slate-800">
                  แก้ไขรูปภาพและกำหนดเวลาแสดง
                </h3>
                <p className="text-xs text-slate-500">ตั้งค่าชื่อและช่วงวันเวลาที่ต้องการให้แสดงบนจอทีวี</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="edit-image-title" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  ชื่อประกาศ / รูปภาพ
                </label>
                <input
                  id="edit-image-title"
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              {!scheduleSupported && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  หมายเหตุ: ต้องรันไฟล์ SQL `supabase/migrations/20261126_add_image_schedule.sql` ใน Supabase ก่อนจึงจะบันทึกช่วงเวลาแสดงผลได้
                </p>
              )}

              <div className="rounded-2xl border border-slate-200/80 bg-white/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <CalendarClock className="h-4 w-4 text-primary" />
                    กำหนดเวลาแสดงผลอัตโนมัติ (ไม่บังคับ)
                  </span>
                  {(editStartAt || editEndAt) && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditStartAt('')
                        setEditEndAt('')
                      }}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      ล้างกำหนดเวลา
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="edit-start-at" className="mb-1 block text-xs font-medium text-slate-600">
                      เริ่มแสดง
                    </label>
                    <input
                      id="edit-start-at"
                      type="datetime-local"
                      value={editStartAt}
                      onChange={(e) => setEditStartAt(e.target.value)}
                      className="input-field px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-end-at" className="mb-1 block text-xs font-medium text-slate-600">
                      สิ้นสุดการแสดง
                    </label>
                    <input
                      id="edit-end-at"
                      type="datetime-local"
                      value={editEndAt}
                      onChange={(e) => setEditEndAt(e.target.value)}
                      className="input-field px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditTarget(null)}
                className="btn-secondary"
              >
                ยกเลิก
              </button>
              <button type="submit" disabled={savingEdit} className="btn-primary">
                {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                บันทึกการเปลี่ยนแปลง
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="glass-card w-full max-w-md rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 id="delete-modal-title" className="text-base font-bold text-slate-800">
                  ยืนยันการลบรูปภาพ
                </h3>
                <p className="text-xs text-slate-500">การลบนี้ไม่สามารถย้อนกลับได้</p>
              </div>
            </div>

            <p className="mb-6 text-sm text-slate-600">
              {th.images.deleteConfirm(deleteTarget.title)}
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="btn-secondary"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-red-700 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                ลบรูปภาพ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
