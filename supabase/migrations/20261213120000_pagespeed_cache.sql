-- Cache of Google PageSpeed Insights results (free API, keyless allowed) so repeat audits don't re-spend the
-- shared quota. Service role only; results always carry the time Google measured them.
CREATE TABLE IF NOT EXISTS public.pagespeed_cache (
  key text PRIMARY KEY CHECK (char_length(key) <= 600),
  result jsonb NOT NULL,
  measured_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pagespeed_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pagespeed_cache FROM anon, authenticated;
GRANT ALL ON public.pagespeed_cache TO service_role;
CREATE INDEX IF NOT EXISTS pagespeed_cache_measured_idx ON public.pagespeed_cache (measured_at);
