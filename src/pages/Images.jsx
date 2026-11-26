import { useCallback, useEffect, useState } from 'react'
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
import { Search, Loader2, AlertCircle, CheckCircle2, Trash2, X } from 'lucide-react'
import { supabase, STORAGE_BUCKET } from '../lib/supabase'
import GlassCard from '../components/GlassCard'
import UploadZone from '../components/UploadZone'
import ImageCard from '../components/ImageCard'
import PageHeader from '../components/PageHeader'
import { th } from '../i18n/th'
import { IMAGE_UPLOAD_LIMITS, optimizeImage } from '../lib/optimizeImage'

export default function Images() {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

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
    if (!deleteTarget) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !deleting) setDeleteTarget(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deleteTarget, deleting])

  const fetchImages = useCallback(async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('images')
        .select('*')
        .order('display_order', { ascending: true })

      if (fetchError) throw fetchError
      setImages(data ?? [])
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

  const handleDragEnd = async (event) => {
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

  const filtered = images.filter(
    (img) =>
      img.title.toLowerCase().includes(search.toLowerCase()) ||
      img.filename.toLowerCase().includes(search.toLowerCase())
  )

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
          <button onClick={() => setError('')} className="btn-icon text-red-400 hover:text-red-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <GlassCard title={th.images.upload} subtitle={th.images.uploadDesc}>
        <UploadZone
          onUpload={handleUpload}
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
          <div className="relative w-full sm:w-auto">
            <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={th.images.search}
              className="input-field w-full pl-10 sm:w-56"
            />
          </div>
        }
      >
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
              {search ? th.images.noMatch : th.images.empty}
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
                    onToggle={handleToggle}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </GlassCard>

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
