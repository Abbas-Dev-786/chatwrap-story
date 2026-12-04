CREATE TABLE public.wraps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  manage_token_hash text NOT NULL,
  title text NOT NULL DEFAULT '',
  content jsonb NOT NULL,
  disabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.wraps TO service_role;
ALTER TABLE public.wraps ENABLE ROW LEVEL SECURITY;