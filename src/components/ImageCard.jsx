import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CalendarClock, Eye, EyeOff, GripVertical, Maximize2, Pencil, Trash2 } from 'lucide-react'
import { formatScheduleShort, getImageScheduleState } from '../lib/imageSchedule'
import { th } from '../i18n/th'

const SCHEDULE_BADGE = {
  upcoming: { label: 'รอถึงเวลาแสดง', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  active: { label: 'กำลังแสดงตามกำหนด', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  expired: { label: 'หมดอายุแล้ว', className: 'bg-amber-50 text-amber-700 border-amber-200' },
}

export default function ImageCard({
  image,
  orderNumber,
  canReorder = true,
  onToggle,
  onDelete,
  onPreview,
  onEdit,
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: image.id,
    disabled: !canReorder,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 10 : 1,
  }

  const scheduleState = getImageScheduleState(image)
  const scheduleMeta = SCHEDULE_BADGE[scheduleState]

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`image-card ${!image.active ? 'image-card--inactive' : ''}`}
    >
      <div className="group relative aspect-video overflow-hidden bg-slate-100">
        <button
          type="button"
          onClick={() => onPreview(image)}
          className="block h-full w-full cursor-zoom-in text-left focus:outline-none"
          title="คลิกเพื่อดูภาพเต็ม"
        >
          <img
            src={image.image_url}
            alt={image.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <span className="pointer-events-none absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900/55 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
            <Maximize2 className="h-4 w-4" />
          </span>
        </button>

        {canReorder && (
          <div className="absolute top-2 left-2">
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="glass-dark cursor-grab rounded-xl p-2 text-white active:cursor-grabbing"
              aria-label={th.images.dragReorder}
              title={th.images.dragReorder}
            >
              <GripVertical className="h-4 w-4" />
            </button>
          </div>
        )}

        {orderNumber != null && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-slate-900/70 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
            #{orderNumber}
          </span>
        )}

        {image.active && (
          <div className="pointer-events-none absolute top-2 right-2">
            <span className="rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              แสดงผล
            </span>
          </div>
        )}

        {!image.active && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px]">
            <span className="rounded-full bg-white/95 px-4 py-1.5 text-xs font-semibold text-slate-600 shadow">
              {th.images.disabled}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-2.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">{image.title}</p>
            <p className="truncate text-xs text-slate-400">{image.filename}</p>
          </div>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => onEdit(image)}
              className="btn-icon btn-icon-primary"
              title="แก้ไขชื่อและกำหนดเวลาแสดง"
              aria-label="แก้ไขชื่อและกำหนดเวลาแสดง"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggle(image)}
              className="btn-icon btn-icon-primary"
              title={image.active ? th.images.disable : th.images.enable}
              aria-label={image.active ? th.images.disable : th.images.enable}
            >
              {image.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onDelete(image)}
              className="btn-icon btn-icon-danger"
              title={th.images.delete}
              aria-label={th.images.delete}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {scheduleMeta && (
          <div className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium ${scheduleMeta.className}`}>
            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {scheduleMeta.label}
              {image.start_at ? ` · เริ่ม ${formatScheduleShort(image.start_at)}` : ''}
              {image.end_at ? ` · ถึง ${formatScheduleShort(image.end_at)}` : ''}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
