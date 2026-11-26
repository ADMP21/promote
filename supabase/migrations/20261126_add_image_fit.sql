ALTER TABLE public.display_settings
  ADD COLUMN IF NOT EXISTS image_fit TEXT NOT NULL DEFAULT 'ambient';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'display_settings_image_fit_check'
      AND conrelid = 'public.display_settings'::regclass
  ) THEN
    ALTER TABLE public.display_settings
      ADD CONSTRAINT display_settings_image_fit_check
      CHECK (image_fit IN ('ambient', 'cover'));
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
