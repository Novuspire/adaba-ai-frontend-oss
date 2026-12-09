"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, type PanInfo } from "motion/react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export type DashboardTip = {
  id: string;
  title: string;
  description: string;
  action: string;
  href: string;
  image: StaticImageData | string;
};

export const TIP_ROTATION_MS = 10000;
const ease = [0.23, 1, 0.32, 1] as const;

function TipContent({ tip, index, count, direction, reduced, onSwipe, onInteract }: {
  tip: DashboardTip; index: number; count: number; direction: number; reduced: boolean; onSwipe: (direction: number) => void; onInteract: () => void;
}) {
  const present = useIsPresent();
  const lastDrag = useRef(0);
  function finishSwipe(_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    lastDrag.current = Date.now();
    if (Math.abs(info.offset.x) > 40 || Math.abs(info.velocity.x) > 500) onSwipe((Math.abs(info.offset.x) > 10 ? info.offset.x : info.velocity.x) < 0 ? 1 : -1);
  }
  return <motion.div
    role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}: ${tip.title}`}
    aria-hidden={!present} inert={!present || undefined}
    className="relative col-start-1 row-start-1 flex min-h-80 flex-col justify-center px-6 pb-2 pt-8 sm:min-h-68 sm:px-9 sm:pt-7"
    custom={direction}
    variants={{ enter: (value: number) => ({ opacity: .3, transform: reduced ? "none" : `translate3d(${value * 18}px, 0, 0)` }),
      visible: { opacity: 1, transform: "translate3d(0, 0, 0)" },
      leave: (value: number) => ({ opacity: 0, transform: reduced ? "none" : `translate3d(${value * -12}px, 0, 0)` }) }}
    initial="enter" animate="visible" exit="leave" transition={{ duration: reduced ? .1 : .4, ease }}
    drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={.12} dragMomentum={false}
    onDragStart={onInteract} onDragEnd={finishSwipe} style={{ touchAction: "pan-y" }}
    onClickCapture={event => { if (Date.now() - lastDrag.current < 300) { event.preventDefault(); event.stopPropagation(); } }}
  >
    <h2 className="max-w-[18ch] text-balance font-heading text-2xl font-bold leading-tight text-white sm:text-3xl">{tip.title}</h2>
    <p className="mt-3 max-w-[46ch] text-base leading-6 text-white/95">{tip.description}</p>
    <Link href={tip.href} draggable={false} className="mt-4 inline-flex min-h-11 w-fit items-center gap-2 rounded-md font-heading text-sm font-semibold text-brand-gold-soft underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-gold-soft">
      {tip.action}<ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  </motion.div>;
}

export function TipCarousel({ tips, label = "Helpful tips for your dashboard" }: { tips: readonly DashboardTip[]; label?: string }) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [explicitStart, setExplicitStart] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(true);
  const [inView, setInView] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  const root = useRef<HTMLElement>(null);
  const rotationEnabled = playing && (!reduced || explicitStart);
  const rotationRunning = rotationEnabled && !hovered && visible && inView && tips.length > 1;
  const activeIndex = tips.length ? index % tips.length : 0;
  const tip = tips[activeIndex];

  useEffect(() => {
    const update = () => setVisible(document.visibilityState !== "hidden");
    update(); document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => setInView(entries[0]?.isIntersecting ?? false), { threshold: .1 });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!rotationEnabled || hovered || !visible || !inView || tips.length < 2) return;
    const timeout = window.setTimeout(() => { setDirection(1); setIndex(value => (value + 1) % tips.length); }, TIP_ROTATION_MS);
    return () => window.clearTimeout(timeout);
  }, [rotationEnabled, hovered, visible, inView, activeIndex, tips.length]);

  function choose(next: number, movement: number) {
    if (!tips.length) return;
    const target = (next + tips.length) % tips.length;
    setPlaying(false); setDirection(movement); setIndex(target);
    setAnnouncement(`Tip ${target + 1} of ${tips.length}: ${tips[target].title}`);
  }
  if (!tip) return null;
  const controls = "shrink-0 border-white/40 bg-brand-primary-dark/75 text-white shadow-none hover:bg-brand-primary-dark/90 hover:text-white focus-visible:ring-brand-gold-soft";
  return <motion.section
    ref={root} role="region" aria-roledescription="carousel" aria-label={label}
    className="relative isolate mt-6 overflow-hidden rounded-xl bg-brand-primary-dark text-white"
    initial={{ opacity: .92, transform: reduced ? "none" : "translate3d(0, 6px, 0)" }}
    animate={{ opacity: 1, transform: "none" }} transition={{ duration: reduced ? .1 : .28, ease }}
    onPointerEnter={event => { if (event.pointerType === "mouse" || event.pointerType === "pen") setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onPointerDown={event => { if (event.pointerType === "touch" && !(event.target instanceof Element && event.target.closest("[data-tip-rotation]"))) setPlaying(false); }}
    onFocusCapture={event => { if (!(event.target instanceof Element && event.target.closest("[data-tip-rotation]"))) setPlaying(false); }}
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowRight") { event.preventDefault(); choose(activeIndex + 1, 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); choose(activeIndex - 1, -1); }
    }}
  >
    {tips.length > 1 ? <Button type="button" data-tip-rotation size="icon" variant="outline" className={`absolute right-4 top-4 z-20 ${controls}`}
      aria-label={rotationEnabled ? "Pause automatic tips" : "Play automatic tips"}
      onClick={() => { if (rotationEnabled) setPlaying(false); else { setExplicitStart(true); setPlaying(true); } }}>
      {rotationEnabled ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
    </Button> : null}
    <AnimatePresence initial={false}>
      <motion.div key={tip.id} className="pointer-events-none absolute inset-0 -z-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? .1 : .5 }}>
        <Image src={tip.image} alt="" fill sizes="(min-width: 1720px) 1310px, (min-width: 1024px) calc(100vw - 352px), (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
          loading={activeIndex === 0 ? "eager" : "lazy"} placeholder={typeof tip.image === "string" ? "empty" : "blur"}
          className="object-cover object-[78%_40%] sm:object-[center_40%]" />
      </motion.div>
    </AnimatePresence>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-brand-primary-dark/95 via-brand-primary-dark/85 to-brand-primary-dark/35 sm:via-brand-primary-dark/65 sm:to-brand-primary-dark/10" />
    <div className="grid">
      <AnimatePresence initial={false} custom={direction}>
        <TipContent key={tip.id} tip={tip} index={activeIndex} count={tips.length} direction={direction} reduced={Boolean(reduced)} onSwipe={movement => choose(activeIndex + movement, movement)} onInteract={() => setPlaying(false)} />
      </AnimatePresence>
    </div>
    <div className="relative flex flex-wrap items-center justify-between gap-2 px-5 pb-5 sm:px-8 sm:pb-6">
      <div className="flex" aria-label="Choose a tip">{tips.map((item, position) => <button key={item.id} type="button" aria-label={`Show tip ${position + 1}: ${item.title}`}
        aria-current={position === activeIndex ? "true" : undefined} onClick={() => choose(position, position >= activeIndex ? 1 : -1)}
        className="flex size-10 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-gold-soft">
        <span aria-hidden="true" className={`h-2 rounded-full transition-[width,background-color] duration-200 motion-reduce:transition-none ${position === activeIndex ? "w-7 bg-brand-gold-soft" : "w-2 bg-white/65"}`} />
      </button>)}</div>
      {tips.length > 1 ? <div className="flex gap-2"><Button type="button" size="icon" variant="outline" className={controls} aria-label="Previous tip" onClick={() => choose(activeIndex - 1, -1)}><ArrowLeft aria-hidden="true" className="size-4" /></Button><Button type="button" size="icon" variant="outline" className={controls} aria-label="Next tip" onClick={() => choose(activeIndex + 1, 1)}><ArrowRight aria-hidden="true" className="size-4" /></Button></div> : null}
    </div>
    {tips.length > 1 ? <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
      <motion.div key={`${activeIndex}-${rotationRunning}`} className="h-full origin-left bg-brand-gold-soft"
        initial={{ scaleX: 0 }} animate={{ scaleX: rotationRunning ? 1 : 0 }}
        transition={{ duration: rotationRunning ? TIP_ROTATION_MS / 1000 : 0, ease: "linear" }} />
    </div> : null}
    <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
  </motion.section>;
}
