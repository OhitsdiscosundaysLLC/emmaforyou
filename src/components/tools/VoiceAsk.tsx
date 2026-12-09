import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import EmmaChat, { pendingAsk } from "./EmmaChat";

/**
 * Floating "Ask Emma AI" (persistent entry point on every public page). The chat itself is EmmaChat, the same
 * conversation as the homepage Emma AI section. Other tools open it with the `efy-open-ask` event (a question
 * string, or { qualify: true, business? } for the 4-tap recommendation).
 */
export default function VoiceAsk() {
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  useEffect(() => { openRef.current = open; }, [open]);
  useEffect(() => {
    const onOpen = (e: Event) => {
      // While open, the chat handles the event itself; while closed, keep it for the chat to pick up on mount.
      if (!openRef.current) pendingAsk.current = (e as CustomEvent<unknown>).detail ?? undefined;
      setOpen(true);
    };
    window.addEventListener("efy-open-ask", onOpen);
    return () => window.removeEventListener("efy-open-ask", onOpen);
  }, []);

  if (pathname.startsWith("/dashboard") || pathname.startsWith("/portal") || pathname.startsWith("/community") || pathname.startsWith("/p/")) return null;

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Ask Emma AI a question"
        className="fixed bottom-5 left-5 z-[60] hidden items-center gap-2 rounded-full border border-border bg-card/95 px-4 py-3 text-sm font-semibold text-foreground shadow-[var(--shadow-card-hover)] backdrop-blur transition hover:border-[var(--emma-violet)] md:flex">
        <span className="relative grid h-6 w-6 place-items-center rounded-full bg-[var(--emma-violet)] text-white"><Sparkles className="h-3.5 w-3.5" /></span>
        Ask Emma AI
      </button>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
            <motion.div role="dialog" aria-modal="true" aria-labelledby="ask-title" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
              className="flex h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] border border-border bg-card shadow-2xl sm:h-[620px] sm:rounded-[24px]">
              <EmmaChat variant="modal" onClose={() => setOpen(false)} onNavigate={() => setOpen(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
