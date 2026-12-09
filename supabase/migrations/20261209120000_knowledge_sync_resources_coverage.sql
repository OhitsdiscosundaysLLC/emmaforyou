-- Emma AI completion (2026-12-09): event-driven knowledge sync, resource library, owner-editable business facts,
-- per-family daily content coverage with usage/cost tracking and a monthly spending cap. Additive only.

-- ---------------------------------------------------------------- 1. Resource library
CREATE TABLE IF NOT EXISTS public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{2,90}$'),
  title text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 160),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 20 AND 400),
  kind text NOT NULL DEFAULT 'guide' CHECK (kind IN ('guide', 'template', 'checklist', 'download', 'educational', 'tool')),
  category text NOT NULL DEFAULT 'General' CHECK (char_length(category) <= 60),
  tags text[] NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 12),
  family text CHECK (family IS NULL OR char_length(family) <= 60),
  service_href text CHECK (service_href IS NULL OR service_href ~ '^/[a-z0-9/_-]*$'),
  body_md text NOT NULL DEFAULT '' CHECK (char_length(body_md) <= 60000),
  sections jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(sections) = 'array'),
  how_to_use text[] NOT NULL DEFAULT '{}',
  -- A downloadable file is shown only when this points at a file that exists (checked by the admin page on save).
  file_url text CHECK (file_url IS NULL OR file_url ~ '^https://aobcoawteallsvmcynvm\.supabase\.co/storage/v1/object/public/'),
  file_label text,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  quality jsonb,
  origin text NOT NULL DEFAULT 'owner' CHECK (origin IN ('owner', 'engine')),
  run_id uuid,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS resources_status_idx ON public.resources (status, published_at DESC);
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.resources TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.resources TO authenticated;
GRANT ALL ON public.resources TO service_role;
DROP POLICY IF EXISTS "resources public read" ON public.resources;
CREATE POLICY "resources public read" ON public.resources FOR SELECT TO anon, authenticated USING (status = 'published' OR public.site_can('content.draft'::text));
DROP POLICY IF EXISTS "resources staff write" ON public.resources;
CREATE POLICY "resources staff write" ON public.resources FOR INSERT TO authenticated WITH CHECK (public.site_can('content.draft'::text) AND (status <> 'published' OR public.has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "resources staff update" ON public.resources;
CREATE POLICY "resources staff update" ON public.resources FOR UPDATE TO authenticated USING (public.site_can('content.draft'::text)) WITH CHECK (public.site_can('content.draft'::text) AND (status <> 'published' OR public.has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "resources admin delete" ON public.resources;
CREATE POLICY "resources admin delete" ON public.resources FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Knowledge base articles written by the content engine (the hand-written guides stay in code).
ALTER TABLE public.knowledge_articles
  ADD COLUMN IF NOT EXISTS family text,
  ADD COLUMN IF NOT EXISTS sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS quality jsonb,
  ADD COLUMN IF NOT EXISTS run_id uuid,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- ---------------------------------------------------------------- 2. Owner-editable business facts for Emma
-- Prices, policies, contact and business details, FAQ answers: published facts reach Emma within a minute, no deploy.
CREATE TABLE IF NOT EXISTS public.knowledge_facts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'business' CHECK (kind IN ('service', 'pricing', 'policy', 'contact', 'business', 'faq', 'page')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 200),
  body text NOT NULL CHECK (char_length(body) BETWEEN 5 AND 4000),
  href text NOT NULL DEFAULT '/contact' CHECK (href ~ '^/[A-Za-z0-9/_#-]*$'),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.knowledge_facts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.knowledge_facts FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.knowledge_facts TO authenticated;
GRANT ALL ON public.knowledge_facts TO service_role;
DROP POLICY IF EXISTS "facts staff read" ON public.knowledge_facts;
CREATE POLICY "facts staff read" ON public.knowledge_facts FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
DROP POLICY IF EXISTS "facts admin write" ON public.knowledge_facts;
CREATE POLICY "facts admin write" ON public.knowledge_facts FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ---------------------------------------------------------------- 3. Central knowledge index + event-driven sync
CREATE TABLE IF NOT EXISTS public.knowledge_documents (
  id bigserial PRIMARY KEY,
  source_type text NOT NULL CHECK (source_type IN ('blog', 'kb', 'resource', 'fact', 'setting')),
  source_id text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  href text NOT NULL,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  version integer NOT NULL DEFAULT 1,
  content_hash text NOT NULL,
  status text NOT NULL DEFAULT 'current' CHECK (status IN ('current', 'superseded', 'archived')),
  published_at timestamptz,
  indexed_at timestamptz NOT NULL DEFAULT now(),
  replaced_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS knowledge_documents_current_uidx ON public.knowledge_documents (source_type, source_id) WHERE status = 'current';
CREATE INDEX IF NOT EXISTS knowledge_documents_status_idx ON public.knowledge_documents (status, source_type);

CREATE TABLE IF NOT EXISTS public.knowledge_sync_queue (
  id bigserial PRIMARY KEY,
  source_type text NOT NULL,
  source_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'failed')),
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  error text,
  enqueued_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS knowledge_sync_queue_pending_uidx ON public.knowledge_sync_queue (source_type, source_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS knowledge_sync_queue_due_idx ON public.knowledge_sync_queue (status, next_attempt_at);

CREATE TABLE IF NOT EXISTS public.knowledge_sync_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  source_type text NOT NULL,
  source_id text NOT NULL,
  action text NOT NULL CHECK (action IN ('indexed', 'updated', 'unchanged', 'archived', 'skipped', 'failed', 'retry')),
  version integer,
  detail text
);
CREATE INDEX IF NOT EXISTS knowledge_sync_log_at_idx ON public.knowledge_sync_log (at DESC);

ALTER TABLE public.knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_sync_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_sync_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.knowledge_documents, public.knowledge_sync_queue, public.knowledge_sync_log FROM anon;
GRANT SELECT ON public.knowledge_documents, public.knowledge_sync_queue, public.knowledge_sync_log TO authenticated;
GRANT ALL ON public.knowledge_documents, public.knowledge_sync_queue, public.knowledge_sync_log TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.knowledge_documents_id_seq, public.knowledge_sync_queue_id_seq, public.knowledge_sync_log_id_seq TO service_role;
DROP POLICY IF EXISTS "staff read knowledge documents" ON public.knowledge_documents;
CREATE POLICY "staff read knowledge documents" ON public.knowledge_documents FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
DROP POLICY IF EXISTS "staff read knowledge queue" ON public.knowledge_sync_queue;
CREATE POLICY "staff read knowledge queue" ON public.knowledge_sync_queue FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
DROP POLICY IF EXISTS "staff read knowledge log" ON public.knowledge_sync_log;
CREATE POLICY "staff read knowledge log" ON public.knowledge_sync_log FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));

-- Change detection: every insert/update/delete of a knowledge source queues it (coalesced while pending).
CREATE OR REPLACE FUNCTION public.knowledge_enqueue() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sid text;
BEGIN
  sid := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ->> TG_ARGV[1] ELSE to_jsonb(NEW) ->> TG_ARGV[1] END;
  IF TG_ARGV[0] = 'setting' AND NOT (sid LIKE 'service:%' OR sid LIKE 'seo:%' OR sid = 'announce') THEN RETURN NULL; END IF;
  INSERT INTO public.knowledge_sync_queue (source_type, source_id) VALUES (TG_ARGV[0], sid)
  ON CONFLICT (source_type, source_id) WHERE status = 'pending' DO UPDATE SET next_attempt_at = LEAST(public.knowledge_sync_queue.next_attempt_at, now());
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN RETURN NULL; -- never block the content change itself
END $$;

DROP TRIGGER IF EXISTS knowledge_enqueue ON public.blog_articles;
CREATE TRIGGER knowledge_enqueue AFTER INSERT OR UPDATE OR DELETE ON public.blog_articles FOR EACH ROW EXECUTE FUNCTION public.knowledge_enqueue('blog', 'id');
DROP TRIGGER IF EXISTS knowledge_enqueue ON public.knowledge_articles;
CREATE TRIGGER knowledge_enqueue AFTER INSERT OR UPDATE OR DELETE ON public.knowledge_articles FOR EACH ROW EXECUTE FUNCTION public.knowledge_enqueue('kb', 'id');
DROP TRIGGER IF EXISTS knowledge_enqueue ON public.resources;
CREATE TRIGGER knowledge_enqueue AFTER INSERT OR UPDATE OR DELETE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.knowledge_enqueue('resource', 'id');
DROP TRIGGER IF EXISTS knowledge_enqueue ON public.knowledge_facts;
CREATE TRIGGER knowledge_enqueue AFTER INSERT OR UPDATE OR DELETE ON public.knowledge_facts FOR EACH ROW EXECUTE FUNCTION public.knowledge_enqueue('fact', 'id');
DROP TRIGGER IF EXISTS knowledge_enqueue ON public.site_settings;
CREATE TRIGGER knowledge_enqueue AFTER INSERT OR UPDATE OR DELETE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.knowledge_enqueue('setting', 'key');

-- Extraction + validation: only published, public content becomes knowledge. Returns NULL title when the source
-- is not (or no longer) public, which archives its current document.
CREATE OR REPLACE FUNCTION public.knowledge_extract(_type text, _id text, OUT title text, OUT body text, OUT href text, OUT meta jsonb, OUT published_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; v jsonb; k text;
BEGIN
  meta := '{}'::jsonb;
  IF _type = 'blog' THEN
    SELECT * INTO r FROM blog_articles WHERE id::text = _id AND status = 'published';
    IF FOUND THEN title := r.title; body := concat_ws(' ', r.excerpt, '(' || r.category || ')', left(regexp_replace(r.body, '\s+', ' ', 'g'), 900)); href := '/blog/' || r.slug; published_at := r.published_at; meta := jsonb_build_object('kind', 'Article', 'family', r.family); END IF;
  ELSIF _type = 'kb' THEN
    SELECT * INTO r FROM knowledge_articles WHERE id::text = _id AND published = true;
    IF FOUND THEN title := r.title; body := concat_ws(' ', r.excerpt, left(regexp_replace(r.body_md, '\s+', ' ', 'g'), 900)); href := '/knowledge-base/' || r.slug; published_at := r.created_at; meta := jsonb_build_object('kind', 'Guide', 'family', r.family); END IF;
  ELSIF _type = 'resource' THEN
    SELECT * INTO r FROM resources WHERE id::text = _id AND status = 'published';
    IF FOUND THEN title := r.title || ' (free ' || r.kind || ')'; body := concat_ws(' ', r.summary, 'Tags: ' || array_to_string(r.tags, ', ') || '.', left(regexp_replace(r.body_md, '\s+', ' ', 'g'), 700)); href := '/free-resources/' || r.slug; published_at := r.published_at; meta := jsonb_build_object('kind', 'Guide', 'family', r.family); END IF;
  ELSIF _type = 'fact' THEN
    SELECT * INTO r FROM knowledge_facts WHERE id::text = _id AND status = 'published';
    IF FOUND THEN title := r.title; body := r.body; href := r.href; published_at := r.updated_at; meta := jsonb_build_object('kind', CASE r.kind WHEN 'pricing' THEN 'Pricing' WHEN 'service' THEN 'Service' ELSE 'Answer' END, 'fact', r.kind); END IF;
  ELSIF _type = 'setting' THEN
    SELECT s.published INTO v FROM site_settings s WHERE s.key = _id AND s.published IS NOT NULL;
    IF FOUND AND v IS NOT NULL THEN
      published_at := now();
      IF _id LIKE 'service:%' THEN
        k := substr(_id, 9);
        href := CASE WHEN k LIKE 'svc-%' THEN '/services/' || substr(k, 5) WHEN k LIKE 'exp-%' THEN '/expertise/' || substr(k, 5) ELSE '/services' END;
        IF coalesce((v ->> 'hidden')::boolean, false) THEN
          title := 'Service not currently listed: ' || k; body := 'This service is hidden on the website. Do not offer or recommend it.'; meta := jsonb_build_object('kind', 'Service', 'hidden', true);
        ELSIF coalesce(v ->> 'name', '') <> '' OR coalesce(v ->> 'short', '') <> '' THEN
          title := coalesce(nullif(v ->> 'name', ''), k); body := concat_ws(' ', 'Current service listing:', nullif(v ->> 'name', ''), nullif(v ->> 'short', '')); meta := jsonb_build_object('kind', 'Service', 'override', true);
        END IF;
      ELSIF _id LIKE 'seo:%' THEN
        href := substr(_id, 5);
        IF coalesce((v ->> 'noindex')::boolean, false) THEN NULL; -- search setting only, nothing for Emma
        ELSIF coalesce(v ->> 'title', '') <> '' OR coalesce(v ->> 'description', '') <> '' THEN
          title := coalesce(nullif(v ->> 'title', ''), href); body := coalesce(nullif(v ->> 'description', ''), title); meta := jsonb_build_object('kind', 'Page');
        END IF;
      ELSIF _id = 'announce' AND coalesce((v ->> 'on')::boolean, true) AND coalesce(v ->> 'text', '') <> '' THEN
        title := 'Current announcement on the website'; body := v ->> 'text'; href := coalesce(nullif(v ->> 'href', ''), '/'); meta := jsonb_build_object('kind', 'Answer');
      END IF;
    END IF;
  END IF;
  IF title IS NOT NULL AND (char_length(btrim(coalesce(body, ''))) < 5 OR href IS NULL OR href !~ '^/') THEN title := NULL; END IF; -- validation
END $$;

-- Indexing + old-version replacement + retries + log. Runs every minute (cron) and on demand.
CREATE OR REPLACE FUNCTION public.knowledge_sync_process(_max integer DEFAULT 100) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q record; x record; cur record; h text; n_done int := 0; n_fail int := 0;
BEGIN
  FOR q IN SELECT * FROM knowledge_sync_queue WHERE status = 'pending' AND next_attempt_at <= now() ORDER BY enqueued_at LIMIT _max FOR UPDATE SKIP LOCKED LOOP
    BEGIN
      SELECT * INTO x FROM knowledge_extract(q.source_type, q.source_id);
      SELECT * INTO cur FROM knowledge_documents WHERE source_type = q.source_type AND source_id = q.source_id AND status = 'current';
      IF x.title IS NULL THEN
        IF cur.id IS NOT NULL THEN
          UPDATE knowledge_documents SET status = 'archived', replaced_at = now() WHERE id = cur.id;
          INSERT INTO knowledge_sync_log (source_type, source_id, action, version, detail) VALUES (q.source_type, q.source_id, 'archived', cur.version, 'no longer published');
        ELSE
          INSERT INTO knowledge_sync_log (source_type, source_id, action, detail) VALUES (q.source_type, q.source_id, 'skipped', 'not published (draft, private or empty)');
        END IF;
      ELSE
        h := md5(x.title || '|' || x.body || '|' || x.href || '|' || x.meta::text);
        IF cur.id IS NOT NULL AND cur.content_hash = h THEN
          INSERT INTO knowledge_sync_log (source_type, source_id, action, version) VALUES (q.source_type, q.source_id, 'unchanged', cur.version);
        ELSE
          IF cur.id IS NOT NULL THEN UPDATE knowledge_documents SET status = 'superseded', replaced_at = now() WHERE id = cur.id; END IF;
          INSERT INTO knowledge_documents (source_type, source_id, title, body, href, meta, version, content_hash, published_at)
          VALUES (q.source_type, q.source_id, left(x.title, 240), left(x.body, 4000), x.href, x.meta, coalesce(cur.version, 0) + 1, h, x.published_at);
          INSERT INTO knowledge_sync_log (source_type, source_id, action, version, detail)
          VALUES (q.source_type, q.source_id, CASE WHEN cur.id IS NULL THEN 'indexed' ELSE 'updated' END, coalesce(cur.version, 0) + 1, x.href);
        END IF;
      END IF;
      UPDATE knowledge_sync_queue SET status = 'done', processed_at = now(), attempts = q.attempts + 1, error = NULL WHERE id = q.id;
      n_done := n_done + 1;
    EXCEPTION WHEN OTHERS THEN
      UPDATE knowledge_sync_queue SET attempts = q.attempts + 1, error = left(SQLERRM, 300),
        status = CASE WHEN q.attempts + 1 >= 5 THEN 'failed' ELSE 'pending' END,
        next_attempt_at = now() + make_interval(mins => power(2, q.attempts + 1)::int) WHERE id = q.id;
      INSERT INTO knowledge_sync_log (source_type, source_id, action, detail) VALUES (q.source_type, q.source_id, CASE WHEN q.attempts + 1 >= 5 THEN 'failed' ELSE 'retry' END, left(SQLERRM, 300));
      n_fail := n_fail + 1;
    END;
  END LOOP;
  IF n_done + n_fail > 0 THEN
    UPDATE assistant_knowledge_sync SET last_sync_at = now(), updated_at = now() WHERE id = 1;
  END IF;
  DELETE FROM knowledge_sync_queue WHERE status = 'done' AND processed_at < now() - interval '14 days';
  DELETE FROM knowledge_sync_log WHERE at < now() - interval '60 days';
  RETURN jsonb_build_object('done', n_done, 'failed', n_fail);
END $$;
REVOKE ALL ON FUNCTION public.knowledge_sync_process(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.knowledge_sync_process(integer) TO service_role;

-- Staff "Resync everything": queues every source (used after bulk changes or to recover from failures).
CREATE OR REPLACE FUNCTION public.knowledge_sync_enqueue_all() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  -- Signed-in callers need enquiries access; server/migration calls (no auth.uid()) are allowed.
  IF auth.uid() IS NOT NULL AND NOT public.site_can('enquiries.read'::text) THEN RAISE EXCEPTION 'not allowed'; END IF;
  WITH src AS (
    SELECT 'blog' t, id::text i FROM blog_articles UNION ALL SELECT 'kb', id::text FROM knowledge_articles
    UNION ALL SELECT 'resource', id::text FROM resources UNION ALL SELECT 'fact', id::text FROM knowledge_facts
    UNION ALL SELECT 'setting', key FROM site_settings WHERE key LIKE 'service:%' OR key LIKE 'seo:%' OR key = 'announce'
    UNION ALL SELECT d.source_type, d.source_id FROM knowledge_documents d WHERE d.status = 'current'
  ), ins AS (
    INSERT INTO knowledge_sync_queue (source_type, source_id) SELECT DISTINCT t, i FROM src
    ON CONFLICT (source_type, source_id) WHERE status = 'pending' DO NOTHING RETURNING 1)
  SELECT count(*) INTO n FROM ins;
  UPDATE assistant_knowledge_sync SET resync_requested_at = now(), updated_at = now() WHERE id = 1;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.knowledge_sync_enqueue_all() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.knowledge_sync_enqueue_all() TO authenticated, service_role;

DO $$ BEGIN
  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'emmaforyou-knowledge-sync';
  PERFORM cron.schedule('emmaforyou-knowledge-sync', '* * * * *', 'SELECT public.knowledge_sync_process(100)');
EXCEPTION WHEN undefined_table OR invalid_schema_name THEN NULL;
END $$;

-- ---------------------------------------------------------------- 4. Content coverage, usage and cost controls
ALTER TABLE public.blog_settings
  ADD COLUMN IF NOT EXISTS coverage_mode boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS window_start text NOT NULL DEFAULT '06:00' CHECK (window_start ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  ADD COLUMN IF NOT EXISTS window_end text NOT NULL DEFAULT '21:00' CHECK (window_end ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  -- Owner's limit (2026-12-09): $0.50 per month for the content engine. Spending is paced across the month.
  ADD COLUMN IF NOT EXISTS max_monthly_cost_usd numeric(8,2) NOT NULL DEFAULT 0.50 CHECK (max_monthly_cost_usd >= 0 AND max_monthly_cost_usd <= 1000),
  ADD COLUMN IF NOT EXISTS price_in_per_m numeric(10,4) NOT NULL DEFAULT 0.10 CHECK (price_in_per_m >= 0),
  ADD COLUMN IF NOT EXISTS price_out_per_m numeric(10,4) NOT NULL DEFAULT 0.50 CHECK (price_out_per_m >= 0),
  ADD COLUMN IF NOT EXISTS price_note text NOT NULL DEFAULT 'gpt-6-luna list price per 1M tokens (OpenAI pricing page; checked 2026-12-09)';
DO $$ BEGIN
  ALTER TABLE public.blog_settings ADD CONSTRAINT blog_settings_target_chk CHECK (daily_target BETWEEN 0 AND 60);
EXCEPTION WHEN duplicate_object OR check_violation THEN NULL; END $$;

ALTER TABLE public.blog_runs
  ADD COLUMN IF NOT EXISTS family text,
  ADD COLUMN IF NOT EXISTS destination text,
  ADD COLUMN IF NOT EXISTS ai_calls integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS input_tokens integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS output_tokens integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS model text,
  ADD COLUMN IF NOT EXISTS cost_usd numeric(10,5);
ALTER TABLE public.blog_articles ADD COLUMN IF NOT EXISTS family text;

-- Backfill the knowledge index from everything already published.
SELECT public.knowledge_sync_enqueue_all();
SELECT public.knowledge_sync_process(1000);
