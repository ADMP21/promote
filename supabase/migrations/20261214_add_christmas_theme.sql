ALTER TABLE public.display_settings
  ADD COLUMN IF NOT EXISTS christmas_theme BOOLEAN NOT NULL DEFAULT true;

NOTIFY pgrst, 'reload schema';
