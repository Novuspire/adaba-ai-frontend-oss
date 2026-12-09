"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

const DraftMemory = createContext<Map<string, unknown> | null>(null);
export function WizardDraftProvider({ children }: { children: ReactNode }) {
  const [memory] = useState(() => new Map<string, unknown>());
  return <DraftMemory value={memory}>{children}</DraftMemory>;
}
// Memory lasts only while the authenticated reporting wizard is open. No sensitive
// story or file contents are written to browser storage.
export function useWizardValue<T>(key: string, initial: () => T): [T, Dispatch<SetStateAction<T>>] {
  const memory = useContext(DraftMemory);
  const [value, setValue] = useState<T>(() => memory?.has(key) ? memory.get(key) as T : initial());
  useEffect(()=>{memory?.set(key,value);},[memory,key,value]);
  const update = useCallback<Dispatch<SetStateAction<T>>>(next => setValue(previous => {
    const value = typeof next === "function" ? (next as (previous: T) => T)(previous) : next;
    memory?.set(key, value);
    return value;
  }), [key, memory]);
  return [value, update];
}

export function useWizardAutosave({ revision, save, enabled = true, delay = 800, initialSavedRevision }: { revision: string; save: () => Promise<void>; enabled?: boolean; delay?: number; initialSavedRevision?: string }) {
  const [savedRevision, setSavedRevision] = useState(initialSavedRevision ?? revision);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const latest = useRef({ revision, save });
  const acknowledged = useRef(initialSavedRevision ?? revision);
  const running = useRef<Promise<void> | null>(null);
  const leaving = useRef(false);
  const timerRef=useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(enabled);
  useEffect(() => { latest.current = { revision, save }; active.current = enabled; });
  const flush = useCallback(async () => {
    if(timerRef.current) {clearTimeout(timerRef.current);timerRef.current=null;}
    if (running.current) return running.current;
    const task = (async () => {
      try {
        while (latest.current.revision !== acknowledged.current) {
          const snapshot = latest.current;
          setState("saving"); setError("");
          await snapshot.save();
          acknowledged.current = snapshot.revision;
          setSavedRevision(snapshot.revision);
        }
        setState("saved");
      } catch (failure) {
        setState("error");
        setError(failure instanceof Error ? failure.message : "Changes could not be saved. Please retry.");
        throw failure;
      }
    })();
    running.current = task;
    try { await task; } finally { running.current = null; }
  }, []);
  const dirty = revision !== savedRevision;
  useEffect(() => {
    if (!enabled || !dirty) return;
    const timer = setTimeout(() => { void flush().catch(() => {}); }, delay);
    timerRef.current=timer;
    return () => clearTimeout(timer);
  }, [revision, dirty, enabled, delay, flush]);
  useEffect(() => {
    if (!enabled) return;
    const protect = (event: BeforeUnloadEvent) => {
      if (!leaving.current && latest.current.revision !== acknowledged.current) { event.preventDefault(); event.returnValue = ""; }
    };
    const navigate = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (leaving.current || !(link instanceof HTMLAnchorElement) || link.target || link.download || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || latest.current.revision === acknowledged.current) return;
      event.preventDefault(); event.stopPropagation();
      void flush().then(() => { leaving.current = true; link.click(); }).catch(() => {
        // Keep the survivor and their changes on this step until they choose.
        if (window.confirm("Your latest changes haven’t saved. Leave without saving them?")) { leaving.current = true; link.click(); }
      });
    };
    window.addEventListener("beforeunload", protect);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", protect);
      document.removeEventListener("click", navigate, true);
    };
  }, [enabled, flush]);
  useEffect(() => () => {
    // Browser Back can unmount a step without following a link. The wizard's
    // memory keeps pending values too if this best-effort save cannot finish.
    if (active.current && !leaving.current) void flush().catch(() => {});
  }, [flush]);
  return { flush, dirty, saving: state === "saving", state, error };
}
