-- Allow every tool name the site actually inserts. "Ask Emma (qualified)" (4-tap recommendation form) and
-- "AI assistant chat (qualified)" (qualified chat leads) were missing, so those leads were rejected; the Emma AI
-- team handover is new. Existing names are unchanged.
ALTER TABLE public.tool_requests DROP CONSTRAINT IF EXISTS tool_requests_tool_ok;
ALTER TABLE public.tool_requests ADD CONSTRAINT tool_requests_tool_ok CHECK (tool IN (
  'Smart contract review', 'Goal planner', 'AI assistant chat', 'Exit offer', 'Contact form', 'App planner', 'Solution enquiry', 'Lab enquiry',
  'AI assistant chat (qualified)', 'Ask Emma (qualified)', 'Emma AI: question for the team'));
