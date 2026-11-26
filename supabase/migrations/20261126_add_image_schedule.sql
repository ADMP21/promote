ALTER TABLE public.images
  ADD COLUMN IF NOT EXISTS start_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS end_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'images_schedule_valid_check'
      AND conrelid = 'public.images'::regclass
  ) THEN
    ALTER TABLE public.images
      ADD CONSTRAINT images_schedule_valid_check
      CHECK (end_at IS NULL OR start_at IS NULL OR end_at > start_at);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_images_schedule ON public.images (start_at, end_at);

NOTIFY pgrst, 'reload schema';
