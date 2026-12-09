-- Content safeguards (owner, 2026-12-09):
-- 1/4. Every publish / update / unpublish / archive / delete of public content is recorded with its reason, and each
--      removal is verified (gone from the site, sitemap and Emma's knowledge; inbound internal links reported).
-- 3.   Bulk deletes (more than one row in one statement) of content, conversations or leads are refused unless the
--      transaction states an authorised reason (set_config('efy.bulk_delete_reason', '...', true)).
-- 6.   Every change to the content engine's spending limit, target or switches is recorded with who made it.
-- 5.   Storage for the SEO cleanup monitor.

-- ---------------------------------------------------------------- audit log
CREATE TABLE IF NOT EXISTS public.content_audit_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  content_type text NOT NULL CHECK (content_type IN ('blog', 'kb', 'resource', 'fact')),
  content_id text NOT NULL,
  slug text,
  title text,
  path text,
  action text NOT NULL CHECK (action IN ('published', 'updated', 'unpublished', 'archived', 'deleted', 'drafted')),
  reason text NOT NULL,
  actor text NOT NULL,
  -- Removal verification (unpublished / archived / deleted only).
  verify_status text CHECK (verify_status IS NULL OR verify_status IN ('pending', 'verified', 'attention')),
  verification jsonb,
  verify_attempts integer NOT NULL DEFAULT 0,
  verified_at timestamptz
);
CREATE INDEX IF NOT EXISTS content_audit_log_at_idx ON public.content_audit_log (at DESC);
CREATE INDEX IF NOT EXISTS content_audit_log_verify_idx ON public.content_audit_log (verify_status) WHERE verify_status IN ('pending', 'attention');
ALTER TABLE public.content_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_audit_log FROM anon;
GRANT SELECT ON public.content_audit_log TO authenticated;
GRANT ALL ON public.content_audit_log TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.content_audit_log_id_seq TO service_role;
DROP POLICY IF EXISTS "staff read content audit" ON public.content_audit_log;
CREATE POLICY "staff read content audit" ON public.content_audit_log FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
-- The log is append-only for people: no update/delete grants; only the server (service role) records verification.

-- Optional reason written with the change itself (shown in the log).
ALTER TABLE public.blog_articles ADD COLUMN IF NOT EXISTS change_reason text CHECK (change_reason IS NULL OR char_length(change_reason) <= 500);
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS change_reason text CHECK (change_reason IS NULL OR char_length(change_reason) <= 500);
ALTER TABLE public.resources ADD COLUMN IF NOT EXISTS change_reason text CHECK (change_reason IS NULL OR char_length(change_reason) <= 500);
ALTER TABLE public.knowledge_facts ADD COLUMN IF NOT EXISTS change_reason text CHECK (change_reason IS NULL OR char_length(change_reason) <= 500);

CREATE OR REPLACE FUNCTION public.content_audit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t text := TG_ARGV[0];
  o jsonb := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END;
  n jsonb := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END;
  r jsonb := coalesce(n, o);
  was boolean; now_pub boolean; act text; why text; who text; p text;
BEGIN
  -- Public state before/after.
  was := CASE WHEN o IS NULL THEN false WHEN t = 'kb' THEN coalesce((o ->> 'published')::boolean, false) ELSE o ->> 'status' = 'published' END;
  now_pub := CASE WHEN n IS NULL THEN false WHEN t = 'kb' THEN coalesce((n ->> 'published')::boolean, false) ELSE n ->> 'status' = 'published' END;
  IF TG_OP = 'DELETE' THEN act := 'deleted';
  ELSIF now_pub AND NOT was THEN act := 'published';
  ELSIF was AND NOT now_pub THEN act := CASE WHEN n ->> 'status' = 'archived' THEN 'archived' ELSE 'unpublished' END;
  ELSIF now_pub AND was THEN
    -- Only a change visitors can see counts as an update.
    IF (o ->> 'title') IS DISTINCT FROM (n ->> 'title') OR (o ->> 'slug') IS DISTINCT FROM (n ->> 'slug')
       OR coalesce(o ->> 'body', o ->> 'body_md', '') IS DISTINCT FROM coalesce(n ->> 'body', n ->> 'body_md', '')
       OR coalesce(o ->> 'excerpt', o ->> 'summary', '') IS DISTINCT FROM coalesce(n ->> 'excerpt', n ->> 'summary', '') THEN act := 'updated';
    ELSE RETURN NULL; END IF;
  ELSIF TG_OP = 'INSERT' THEN act := 'drafted';
  ELSE RETURN NULL; -- draft edits are not public changes
  END IF;
  who := CASE WHEN auth.uid() IS NOT NULL THEN 'user:' || auth.uid()::text
              WHEN r ? 'run_id' AND (r ->> 'run_id') IS NOT NULL AND act = 'published' AND TG_OP = 'INSERT' THEN 'content engine'
              ELSE 'system (' || current_user || ')' END;
  -- A reason on the row counts only when this write set it (a stale reason from an earlier change is ignored).
  why := coalesce(nullif(current_setting('efy.change_reason', true), ''),
    nullif(CASE WHEN o IS NULL OR (n ->> 'change_reason') IS DISTINCT FROM (o ->> 'change_reason') THEN n ->> 'change_reason' END, ''),
    CASE WHEN who = 'content engine' THEN 'Content engine: passed the 20-check quality gate and the relevance check'
         WHEN act = 'deleted' THEN 'Deleted (no reason recorded)' ELSE initcap(act) || ' (no reason recorded)' END);
  p := CASE t WHEN 'blog' THEN '/blog/' || (r ->> 'slug') WHEN 'kb' THEN '/knowledge-base/' || (r ->> 'slug')
              WHEN 'resource' THEN '/free-resources/' || (r ->> 'slug') ELSE coalesce(r ->> 'href', '/') END;
  INSERT INTO content_audit_log (content_type, content_id, slug, title, path, action, reason, actor, verify_status)
  VALUES (t, r ->> 'id', r ->> 'slug', left(r ->> 'title', 240), p, act, left(why, 500), who,
          CASE WHEN act IN ('unpublished', 'archived', 'deleted') THEN 'pending' END);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS content_audit ON public.blog_articles;
CREATE TRIGGER content_audit AFTER INSERT OR UPDATE OR DELETE ON public.blog_articles FOR EACH ROW EXECUTE FUNCTION public.content_audit('blog');
DROP TRIGGER IF EXISTS content_audit ON public.knowledge_articles;
CREATE TRIGGER content_audit AFTER INSERT OR UPDATE OR DELETE ON public.knowledge_articles FOR EACH ROW EXECUTE FUNCTION public.content_audit('kb');
DROP TRIGGER IF EXISTS content_audit ON public.resources;
CREATE TRIGGER content_audit AFTER INSERT OR UPDATE OR DELETE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.content_audit('resource');
DROP TRIGGER IF EXISTS content_audit ON public.knowledge_facts;
CREATE TRIGGER content_audit AFTER INSERT OR UPDATE OR DELETE ON public.knowledge_facts FOR EACH ROW EXECUTE FUNCTION public.content_audit('fact');

-- ---------------------------------------------------------------- bulk delete guard
CREATE OR REPLACE FUNCTION public.guard_bulk_delete() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int; why text;
BEGIN
  SELECT count(*) INTO n FROM old_rows;
  IF n <= 1 THEN RETURN NULL; END IF;
  why := nullif(current_setting('efy.bulk_delete_reason', true), '');
  IF why IS NULL THEN
    RAISE EXCEPTION 'Bulk delete of % rows from % refused: deleting more than one row needs an authorised reason (set efy.bulk_delete_reason).', n, TG_TABLE_NAME
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NULL;
END $$;
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['blog_articles', 'knowledge_articles', 'resources', 'knowledge_facts', 'assistant_conversations', 'leads', 'tool_requests', 'lead_crm'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS guard_bulk_delete ON public.%I', t);
    EXECUTE format('CREATE TRIGGER guard_bulk_delete AFTER DELETE ON public.%I REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.guard_bulk_delete()', t);
  END LOOP;
END $$;

-- The 90-day conversation retention (owner-approved policy) is the one standing bulk delete.
CREATE OR REPLACE FUNCTION public.assistant_conversations_prune() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  PERFORM set_config('efy.bulk_delete_reason', '90-day conversation retention policy', true);
  WITH gone AS (
    DELETE FROM public.assistant_conversations
    WHERE updated_at < now() - interval '90 days' AND status NOT IN ('escalated', 'pending')
    RETURNING 1)
  SELECT count(*)::integer INTO n FROM gone;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.assistant_conversations_prune() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------- spending settings history
CREATE TABLE IF NOT EXISTS public.blog_settings_history (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor text NOT NULL,
  changes jsonb NOT NULL
);
ALTER TABLE public.blog_settings_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.blog_settings_history FROM anon;
GRANT SELECT ON public.blog_settings_history TO authenticated;
GRANT ALL ON public.blog_settings_history TO service_role;
DROP POLICY IF EXISTS "staff read settings history" ON public.blog_settings_history;
CREATE POLICY "staff read settings history" ON public.blog_settings_history FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
CREATE OR REPLACE FUNCTION public.blog_settings_audit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ch jsonb := '{}'::jsonb; k text;
BEGIN
  FOREACH k IN ARRAY ARRAY['enabled', 'daily_target', 'max_monthly_cost_usd', 'coverage_mode', 'slots', 'window_start', 'window_end', 'price_in_per_m', 'price_out_per_m'] LOOP
    IF (to_jsonb(OLD) -> k) IS DISTINCT FROM (to_jsonb(NEW) -> k) THEN ch := ch || jsonb_build_object(k, jsonb_build_object('from', to_jsonb(OLD) -> k, 'to', to_jsonb(NEW) -> k)); END IF;
  END LOOP;
  IF ch <> '{}'::jsonb THEN
    INSERT INTO blog_settings_history (actor, changes) VALUES (CASE WHEN auth.uid() IS NOT NULL THEN 'user:' || auth.uid()::text ELSE 'system (' || current_user || ')' END, ch);
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS blog_settings_audit ON public.blog_settings;
CREATE TRIGGER blog_settings_audit AFTER UPDATE ON public.blog_settings FOR EACH ROW EXECUTE FUNCTION public.blog_settings_audit();

-- ---------------------------------------------------------------- SEO cleanup monitor + guard state
CREATE TABLE IF NOT EXISTS public.seo_monitor_runs (
  id bigserial PRIMARY KEY,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'done', 'failed')),
  pages_checked integer NOT NULL DEFAULT 0,
  summary jsonb,
  issues jsonb,
  error text
);
ALTER TABLE public.seo_monitor_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.seo_monitor_runs FROM anon;
GRANT SELECT ON public.seo_monitor_runs TO authenticated;
GRANT ALL ON public.seo_monitor_runs TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.seo_monitor_runs_id_seq TO service_role;
DROP POLICY IF EXISTS "staff read seo monitor" ON public.seo_monitor_runs;
CREATE POLICY "staff read seo monitor" ON public.seo_monitor_runs FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));

CREATE TABLE IF NOT EXISTS public.content_guard_state (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  last_removal_check timestamptz,
  last_seo_run timestamptz,
  seo_run_requested_at timestamptz
);
INSERT INTO public.content_guard_state (id) VALUES (1) ON CONFLICT DO NOTHING;
ALTER TABLE public.content_guard_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_guard_state FROM anon;
GRANT SELECT ON public.content_guard_state TO authenticated;
GRANT UPDATE (seo_run_requested_at) ON public.content_guard_state TO authenticated;
GRANT ALL ON public.content_guard_state TO service_role;
DROP POLICY IF EXISTS "staff read guard state" ON public.content_guard_state;
CREATE POLICY "staff read guard state" ON public.content_guard_state FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
DROP POLICY IF EXISTS "staff request seo run" ON public.content_guard_state;
CREATE POLICY "staff request seo run" ON public.content_guard_state FOR UPDATE TO authenticated USING (public.site_can('enquiries.read'::text)) WITH CHECK (public.site_can('enquiries.read'::text));

-- Every 10 minutes: verify recent removals; once a day (or on request): the SEO crawl. The endpoint decides what is due.
CREATE OR REPLACE FUNCTION public.content_guard_tick() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE s public.blog_settings;
BEGIN
  SELECT * INTO s FROM public.blog_settings WHERE id = 1;
  IF s IS NULL OR coalesce(s.site_url, '') = '' THEN RETURN; END IF;
  PERFORM net.http_post(url := s.site_url || '/api/content-guard', body := '{"source":"cron"}'::jsonb,
    headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 290000);
END $$;
REVOKE ALL ON FUNCTION public.content_guard_tick() FROM PUBLIC, anon, authenticated;
DO $$ BEGIN
  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'emmaforyou-content-guard';
  PERFORM cron.schedule('emmaforyou-content-guard', '3,13,23,33,43,53 * * * *', 'SELECT public.content_guard_tick()');
EXCEPTION WHEN undefined_table OR invalid_schema_name THEN NULL;
END $$;

-- ---------------------------------------------------------------- backfill the record
INSERT INTO content_audit_log (at, content_type, content_id, slug, title, path, action, reason, actor)
SELECT coalesce(published_at, created_at), 'blog', id::text, slug, title, '/blog/' || slug, 'published', 'Published before the content record existed (backfilled 2026-12-09)', 'content engine'
FROM blog_articles WHERE status = 'published';
INSERT INTO content_audit_log (at, content_type, content_id, slug, title, path, action, reason, actor)
SELECT created_at, 'kb', id::text, slug, title, '/knowledge-base/' || slug, 'published', 'Published by the content engine (backfilled 2026-12-09)', 'content engine'
FROM knowledge_articles;
INSERT INTO content_audit_log (at, content_type, content_id, slug, title, path, action, reason, actor, verify_status)
SELECT now(), 'kb', id::text, slug, title, '/knowledge-base/' || slug, 'unpublished',
  'Relevance: the source story (Mazda''s AI car design) does not genuinely relate to the AI Receptionist family; unpublished by Claude with owner approval on 2026-12-09', 'Claude (owner-approved)', 'pending'
FROM knowledge_articles WHERE slug = 'what-mazdas-ai-design-work-can-teach-you-about-an-ai-receptionist';
