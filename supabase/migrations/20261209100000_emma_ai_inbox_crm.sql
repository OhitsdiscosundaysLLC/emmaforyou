-- Emma AI (master spec parts 3, 5, 6): conversation inbox, consent-based escalation, lead CRM, knowledge sync status.
-- Additive only: existing columns, rows and policies are unchanged.

-- 1. Conversation inbox: status, sales stage, service interest, escalation context, internal notes.
ALTER TABLE public.assistant_conversations
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS stage text,
  ADD COLUMN IF NOT EXISTS service text,
  ADD COLUMN IF NOT EXISTS escalation jsonb,
  ADD COLUMN IF NOT EXISTS notes jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS assigned_to text,
  ADD COLUMN IF NOT EXISTS final_response text,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz;
DO $$ BEGIN
  ALTER TABLE public.assistant_conversations ADD CONSTRAINT assistant_conversations_status_chk CHECK (status IN ('open', 'escalated', 'pending', 'resolved'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.assistant_conversations ADD CONSTRAINT assistant_conversations_stage_chk CHECK (stage IS NULL OR stage IN ('exploring', 'problem', 'solutions', 'evaluating', 'ready', 'not_ready'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.assistant_conversations ADD CONSTRAINT assistant_conversations_notes_chk CHECK (jsonb_typeof(notes) = 'array' AND pg_column_size(notes) <= 20000);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS assistant_conversations_status_idx ON public.assistant_conversations (status, updated_at DESC);

-- Staff who can read enquiries can read and manage conversations (admins already could read).
GRANT UPDATE (status, notes, assigned_to, final_response, resolved_at) ON public.assistant_conversations TO authenticated;
DROP POLICY IF EXISTS "staff read assistant conversations" ON public.assistant_conversations;
CREATE POLICY "staff read assistant conversations" ON public.assistant_conversations
  FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
DROP POLICY IF EXISTS "staff manage assistant conversations" ON public.assistant_conversations;
CREATE POLICY "staff manage assistant conversations" ON public.assistant_conversations
  FOR UPDATE TO authenticated USING (public.site_can('enquiries.read'::text)) WITH CHECK (public.site_can('enquiries.read'::text));

-- Escalated conversations are kept until resolved (retention only prunes open/resolved chats).
CREATE OR REPLACE FUNCTION public.assistant_conversations_prune() RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH gone AS (
    DELETE FROM public.assistant_conversations
    WHERE updated_at < now() - interval '90 days' AND status NOT IN ('escalated', 'pending')
    RETURNING 1)
  SELECT count(*)::integer FROM gone;
$$;
REVOKE ALL ON FUNCTION public.assistant_conversations_prune() FROM PUBLIC, anon, authenticated;

-- 2. Lead CRM: one status per lead from any source, keyed like the dashboard and lead_followups (t-<tool_requests id>, l-<leads id>, …).
CREATE TABLE IF NOT EXISTS public.lead_crm (
  lead_key text PRIMARY KEY CHECK (length(lead_key) BETWEEN 3 AND 120),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contact_required', 'qualified', 'consultation_requested', 'proposal_required', 'in_progress', 'won', 'lost', 'not_qualified')),
  service text CHECK (service IS NULL OR length(service) <= 80),
  note text CHECK (note IS NULL OR length(note) <= 2000),
  conversation_id text,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lead_crm ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lead_crm FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.lead_crm TO authenticated;
GRANT ALL ON public.lead_crm TO service_role;
DROP POLICY IF EXISTS "staff read crm" ON public.lead_crm;
CREATE POLICY "staff read crm" ON public.lead_crm FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
DROP POLICY IF EXISTS "staff add crm" ON public.lead_crm;
CREATE POLICY "staff add crm" ON public.lead_crm FOR INSERT TO authenticated WITH CHECK (public.site_can('enquiries.read'::text));
DROP POLICY IF EXISTS "staff update crm" ON public.lead_crm;
CREATE POLICY "staff update crm" ON public.lead_crm FOR UPDATE TO authenticated USING (public.site_can('enquiries.read'::text)) WITH CHECK (public.site_can('enquiries.read'::text));

-- 3. Knowledge sync status (one row). The server records each article refresh; staff can request a resync.
CREATE TABLE IF NOT EXISTS public.assistant_knowledge_sync (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  resync_requested_at timestamptz,
  last_sync_at timestamptz,
  last_counts jsonb,
  last_error text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.assistant_knowledge_sync (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
ALTER TABLE public.assistant_knowledge_sync ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.assistant_knowledge_sync FROM anon;
GRANT SELECT ON public.assistant_knowledge_sync TO authenticated;
GRANT UPDATE (resync_requested_at) ON public.assistant_knowledge_sync TO authenticated;
GRANT ALL ON public.assistant_knowledge_sync TO service_role;
DROP POLICY IF EXISTS "staff read assistant knowledge sync" ON public.assistant_knowledge_sync;
CREATE POLICY "staff read assistant knowledge sync" ON public.assistant_knowledge_sync FOR SELECT TO authenticated USING (public.site_can('enquiries.read'::text));
DROP POLICY IF EXISTS "staff request assistant resync" ON public.assistant_knowledge_sync;
CREATE POLICY "staff request assistant resync" ON public.assistant_knowledge_sync FOR UPDATE TO authenticated USING (public.site_can('enquiries.read'::text)) WITH CHECK (public.site_can('enquiries.read'::text));
