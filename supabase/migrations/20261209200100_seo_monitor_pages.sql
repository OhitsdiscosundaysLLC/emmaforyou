-- SEO cleanup monitor: per-page crawl state so the crawl runs in bounded batches across cron ticks.
CREATE TABLE IF NOT EXISTS public.seo_monitor_pages (
  run_id bigint NOT NULL REFERENCES public.seo_monitor_runs(id) ON DELETE CASCADE,
  path text NOT NULL,
  in_sitemap boolean NOT NULL DEFAULT true,
  checked boolean NOT NULL DEFAULT false,
  status integer,
  location text,
  canonical text,
  noindex boolean,
  title text,
  description text,
  body_hash text,
  links text[] NOT NULL DEFAULT '{}',
  PRIMARY KEY (run_id, path)
);
ALTER TABLE public.seo_monitor_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.seo_monitor_pages FROM anon, authenticated;
GRANT ALL ON public.seo_monitor_pages TO service_role;
ALTER TABLE public.seo_monitor_runs ADD COLUMN IF NOT EXISTS phase text NOT NULL DEFAULT 'crawl';
