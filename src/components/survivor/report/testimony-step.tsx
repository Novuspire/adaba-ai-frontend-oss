"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { format } from "date-fns";
import {
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  Info,
  Microphone,
  X,
} from "@phosphor-icons/react";

import { useWizardAutosave, useWizardValue } from "./wizard-draft";
import { saveReportDraft } from "@/features/reports/api";
import type { Case } from "@/features/cases/types";
import { Button, buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RecordingsPanel } from "@/components/survivor/transcription/recordings-panel";
import { VoiceDictation } from "./voice-dictation";
import { SurvivorIntakeFields } from "@/components/cases/survivor-intake-fields";
import { emptyIntake, type IntakeReceipt } from "@/features/intake/schema";
import { browserApiRequest } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/client";

type TestimonyFormValues = {
  platforms: string[];
  happenedAt: string;
  involvedPeople: string;
  isRecurring: "yes" | "no" | "unsure" | "";
  shareWithLawyer: boolean;
  testimony: string;
};

const ENTRANCE_EASE = [0.23, 1, 0.32, 1] as const;
const ENTRANCE_TRANSITION = {
  duration: 0.28,
  ease: ENTRANCE_EASE,
} as const;

function DatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? new Date(`${value}T00:00:00`) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id="happened-at"
            type="button"
            variant="outline"
            aria-label={selected ? `Date selected: ${format(selected, "PPP")}` : "Choose when it happened"}
            className="w-full justify-between border-input bg-card px-3.5 font-normal text-foreground hover:border-brand-primary hover:bg-card"
          />
        }
      >
        <span className={selected ? "text-foreground" : "text-muted-foreground"}>
          {selected ? format(selected, "PPP") : "Select a date"}
        </span>
        <CalendarBlank aria-hidden="true" className="size-4 text-brand-primary" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-1">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (!date) return;
            onChange(format(date, "yyyy-MM-dd"));
            setOpen(false);
          }}
          disabled={{ after: new Date() }}
        />
      </PopoverContent>
    </Popover>
  );
}

function PlatformTagInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const commitDraft = (candidate = draft) => {
    const additions = candidate
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .filter((item) => !value.some((existing) => existing.toLowerCase() === item.toLowerCase()));

    if (additions.length) onChange([...value, ...additions]);
    setDraft("");
  };

  return (
    <div
      className="flex min-h-10 flex-wrap items-center gap-2 rounded-[8px] border border-input bg-card px-2.5 py-1.5 transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20"
      onClick={(event) => event.currentTarget.querySelector("input")?.focus()}
    >
      {value.map((platform) => (
        <span
          key={platform}
          className="inline-flex min-h-7 items-center gap-1 rounded-full bg-brand-blue-surface pl-2.5 pr-1 text-xs font-semibold text-brand-primary"
        >
          {platform}
          <button
            type="button"
            aria-label={`Remove ${platform}`}
            onClick={() => onChange(value.filter((item) => item !== platform))}
            className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-brand-primary/10 focus-visible:ring-2 focus-visible:ring-brand-interactive/40"
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </span>
      ))}
      <input
        id="platforms"
        value={draft}
        onChange={(event) => {
          const nextValue = event.target.value;
          if (nextValue.includes(",")) {
            const additions = nextValue
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
              .filter((item) => !value.some((existing) => existing.toLowerCase() === item.toLowerCase()));
            if (additions.length) onChange([...value, ...additions]);
            setDraft("");
            return;
          }
          setDraft(nextValue);
        }}
        onKeyDownCapture={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commitDraft(event.currentTarget.value);
          }
          if (event.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={(event) => commitDraft(event.currentTarget.value)}
        placeholder={value.length ? "Add another…" : "e.g. Instagram, WhatsApp, in-person"}
        className="min-w-[150px] flex-1 bg-transparent px-1 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}

export function TestimonyStep({ initialCase, initialDraftId, initialStoryVersion = 0, initialIntake }: { initialCase?: Case; initialDraftId?: string; initialStoryVersion?: number; initialIntake?: IntakeReceipt }) {
  const initial = initialCase?.testimonies[0];
  const details = initial?.additional_context ?? {};
  const initialPlatforms = Array.isArray(details.platforms) ? details.platforms.filter((item): item is string => typeof item === "string") : [];
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [isNavigating, startNavigation] = useTransition();
  const [draftId, setDraftId] = useState<string | undefined>(initialCase?.id ?? initialDraftId);
  const [storyVersion, setStoryVersion] = useState(initialStoryVersion);
  const [hasSavedDraft, setHasSavedDraft] = useState(Boolean(initialCase));
  const [saveError, setSaveError] = useState<string | null>(null);
  const [intake, setIntake] = useWizardValue(`intake:${initialCase?.id ?? initialDraftId ?? "new"}`, () => initialIntake?.intake ?? emptyIntake());
  const [savedVersions,setSavedVersions]=useWizardValue(`story-base:${initialCase?.id ?? initialDraftId ?? "new"}`,()=>({story:initialStoryVersion,intake:initialIntake?.version ?? 0}));
  const versions = useRef(savedVersions);
  const identity = useRef(initialCase?.id ?? initialDraftId);
  const [showDetails, setShowDetails] = useState(false);
  const [showSafety, setShowSafety] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [recordingIds, setRecordingIds] = useWizardValue<string[]>(`recordings:${initialCase?.id ?? initialDraftId ?? "new"}`, () => Array.isArray(details.recording_ids) ? details.recording_ids.filter((id): id is string => typeof id === "string") : []);
  const [platforms, setPlatforms] = useState<string[]>(initialPlatforms);
  const initialValues: TestimonyFormValues = {
      happenedAt: typeof details.reported_date === "string" ? details.reported_date : "",
      involvedPeople: typeof details.involved_people === "string" ? details.involved_people : "",
      isRecurring: ["yes", "no", "unsure"].includes(String(details.is_recurring)) ? details.is_recurring as "yes" | "no" | "unsure" : "",
      platforms: initialPlatforms,
      shareWithLawyer: initialCase?.lawyer_sharing_allowed ?? false,
      testimony: initial?.text ?? "",
    };
  const [storedValues, setStoredValues] = useWizardValue<TestimonyFormValues>(`story:${initialCase?.id ?? initialDraftId ?? "new"}`, () => initialValues);
  const { control, handleSubmit, getValues, register, setValue, subscribe } = useForm<TestimonyFormValues>({defaultValues:storedValues});
  useEffect(() => subscribe({formState:{values:true},callback:({values})=>setStoredValues(values as TestimonyFormValues)}), [subscribe,setStoredValues]);
  const values = useWatch({control}) as TestimonyFormValues;
  const savedIntake = useRef(initialIntake?.intake ?? emptyIntake());
  async function persist(confirm: boolean) {
    const id=identity.current ?? crypto.randomUUID();
    identity.current=id; setDraftId(id);
    if (!draftId) window.history.replaceState(null,"",`?caseId=${id}`);
    if (!values.testimony.trim()) {
      if (!hasSavedDraft) throw new Error("Add part of your story before saving. Your answers are still here.");
      const receipt=await browserApiRequest<IntakeReceipt>(`/api/cases/${id}/survivor-intake`,{method:"PUT",body:JSON.stringify({expected_version:versions.current.intake,intake})});
      versions.current.intake=receipt.version ?? versions.current.intake; setSavedVersions({...versions.current}); savedIntake.current=intake;
      return;
    }
    const receipt=await saveReportDraft(id,{testimony:values.testimony,happened_at:values.happenedAt || null,platforms:values.platforms,
      involved_people:values.involvedPeople,is_recurring:values.isRecurring,share_with_lawyer:values.shareWithLawyer,recording_ids:recordingIds,
      story_confirmed:confirm,expected_story_version:versions.current.story,intake_context:intake,expected_intake_version:versions.current.intake});
    versions.current={story:receipt.story_version ?? versions.current.story+1,intake:receipt.intake_version ?? versions.current.intake+(JSON.stringify(savedIntake.current)!==JSON.stringify(intake)?1:0)};
    setSavedVersions({...versions.current}); savedIntake.current=intake; setStoryVersion(versions.current.story); setHasSavedDraft(true);
  }
  const revision=JSON.stringify({values,intake,recordingIds});
  const autosave=useWizardAutosave({revision,initialSavedRevision:JSON.stringify({values:initialValues,intake:initialIntake?.intake ?? emptyIntake(),recordingIds:Array.isArray(details.recording_ids)?details.recording_ids:[]}),save:()=>persist(false),enabled:!voiceBusy && !isNavigating});
  const testimony = useWatch({ control, name: "testimony" });
  const canContinue = testimony.trim().length > 0;
  const itemInitial = reduceMotion
    ? { opacity: 0.9 }
    : { opacity: 0, transform: "translate3d(0, 8px, 0)" };
  const itemAnimate = { opacity: 1, transform: "translate3d(0, 0, 0)" };


  return (
    <motion.section
      aria-labelledby="testimony-step-title"
      initial={
        reduceMotion
          ? { opacity: 0.9 }
          : { opacity: 0.86, transform: "translate3d(0, 10px, 0)" }
      }
      animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
      transition={{ duration: reduceMotion ? 0.15 : 0.28, ease: ENTRANCE_EASE }}
      className="mx-auto flex w-full max-w-[784px] flex-1 flex-col"
    >
      <motion.div
        initial={itemInitial}
        animate={itemAnimate}
        transition={{ ...ENTRANCE_TRANSITION, delay: reduceMotion ? 0 : 0.02 }}
        className="grid items-center gap-4 sm:grid-cols-[210px_1px_1fr] sm:gap-7"
      >
        <h1
          id="testimony-step-title"
          className="max-w-[12ch] text-balance font-heading text-[2rem] font-bold leading-[1.08] tracking-[-0.03em] text-brand-primary"
        >
          Tell us what happened
        </h1>
        <span
          aria-hidden="true"
          className="hidden h-[68px] w-px bg-border sm:block"
        />
        <p className="max-w-[63ch] text-sm leading-6 text-muted-foreground sm:text-base">
          Tell us what happened, in whatever order you remember. You can type or speak, and come back to add more.
        </p>
      </motion.div>

      <div className="mt-5"><RecordingsPanel caseId={hasSavedDraft ? draftId : undefined} expectedVersion={storyVersion} baseText={testimony} onApplied={(text, version) => {
        setValue("testimony", text, { shouldDirty: false, shouldValidate: true }); setStoryVersion(version); versions.current.story=version;
      }} /></div>
      <form
        onSubmit={submitEvent => { void handleSubmit((values, event) =>
          startNavigation(async () => {
            const exit = (event?.nativeEvent as SubmitEvent | undefined)?.submitter?.getAttribute("value") === "exit";
            if (!exit && !values.testimony.trim()) return;
            setSaveError(null);
            try {
              await autosave.flush();
              if (exit) await persist(false);
              if (!exit) await persist(true);
              router.push(exit ? "/survivor/dashboard" : `/survivor/reports/new/timeline?caseId=${identity.current}`);
            } catch (error) {
              setSaveError(error instanceof ApiError && error.status === 409 ? `${error.message} Your words and answers are still here.` : "We couldn’t save your story. Your words are still here; please try again.");
            }
          }),
        )(submitEvent); }}
        className="mt-6 flex flex-1 flex-col sm:mt-7"
      >
        {autosave.dirty || autosave.state !== "idle" ? <p role="status" className="mb-3 text-sm text-muted-foreground">{autosave.saving ? "Saving your draft…" : autosave.error || (autosave.dirty ? "Changes waiting to save." : "Your draft is saved.")}</p> : null}
        {saveError && <p role="alert" className="mb-4 text-sm text-destructive">{saveError}</p>}
        <fieldset disabled={isNavigating} className="contents">
        <motion.div
          initial={itemInitial}
          animate={itemAnimate}
          transition={{ ...ENTRANCE_TRANSITION, delay: reduceMotion ? 0 : 0.07 }}
        >
          <label
            htmlFor="testimony"
            className="mb-2 block text-sm font-semibold text-foreground"
          >
            What happened?
          </label>
          <div className="relative">
            <textarea
              id="testimony"
              rows={4}
              placeholder="Describe what happened in your own words…"
              {...register("testimony")}
              className="min-h-[118px] w-full resize-y rounded-[8px] border border-input bg-card px-3.5 py-3 pr-12 text-base leading-6 text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 sm:text-sm"
            />
            <button
              type="button"
              aria-label="Record your testimony"
              aria-haspopup="dialog"
              onClick={() => setVoiceOpen(true)}
              className="absolute right-2 top-2 flex size-10 items-center justify-center rounded-full text-brand-primary transition-colors hover:bg-brand-blue-surface focus-visible:ring-3 focus-visible:ring-brand-interactive/30"
            >
              <Microphone aria-hidden="true" className="size-5" />
            </button>
          </div>

          <label className="mt-4 flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-xl border border-brand-primary/15 bg-brand-blue-surface/40 p-4 text-sm text-foreground">
            <span><span className="block font-semibold text-brand-primary">Let my assigned lawyer read my story</span><span className="mt-1 block text-xs text-muted-foreground">Sharing starts after your organization assigns a lawyer.</span></span>
            <span className="relative inline-flex h-6 w-11 shrink-0">
              <input
                type="checkbox"
                role="switch"
                {...register("shareWithLawyer")}
                className="peer h-6 w-11 cursor-pointer appearance-none rounded-full bg-border transition-colors checked:bg-brand-primary focus-visible:ring-3 focus-visible:ring-brand-interactive/30 focus-visible:ring-offset-2"
              />
              <span className="pointer-events-none absolute left-1 top-1 size-4 rounded-full bg-card shadow-sm transition-transform peer-checked:translate-x-5" />
            </span>
          </label>
        </motion.div>

        <Button type="button" variant="outline" aria-expanded={showDetails} aria-controls="story-optional-details" onClick={() => setShowDetails(!showDetails)} className="mt-4 self-start">{showDetails ? "Hide optional details" : "Add details (optional)"}</Button>
        {showDetails ? <div id="story-optional-details">
        <motion.div
          initial={itemInitial}
          animate={itemAnimate}
          transition={{ ...ENTRANCE_TRANSITION, delay: reduceMotion ? 0 : 0.12 }}
          className="mt-4 grid gap-5 sm:grid-cols-2 sm:gap-6"
        >
          <div>
            <label
              htmlFor="happened-at"
              className="mb-2 block text-sm font-semibold text-foreground"
            >
              When did it start? (optional)
            </label>
            <Controller
              control={control}
              name="happenedAt"
              render={({ field }) => <DatePicker value={field.value} onChange={field.onChange} />}
            />
          </div>

          <div>
            <label
              htmlFor="platforms"
              className="mb-2 block text-sm font-semibold text-foreground"
            >
              Where / on which platform?
            </label>
            <PlatformTagInput
              value={platforms}
              onChange={(nextPlatforms) => {
                setPlatforms(nextPlatforms);
                setValue("platforms", nextPlatforms);
              }}
            />
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-muted-foreground">
              <Info
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-brand-primary"
              />
              Press Enter or type a comma to add each platform. You can add
              more than one.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={itemInitial}
          animate={itemAnimate}
          transition={{ ...ENTRANCE_TRANSITION, delay: reduceMotion ? 0 : 0.17 }}
          className="mt-5"
        >
          <label
            htmlFor="involved-people"
            className="mb-2 block text-sm font-semibold text-foreground"
          >
            Who was involved, if known?
          </label>
          <Input
            id="involved-people"
            placeholder="Enter names or descriptions"
            {...register("involvedPeople")}
          />
        </motion.div>
        </div> : null}



        <Button type="button" variant="outline" aria-expanded={showSafety} aria-controls="story-safety-details" onClick={() => setShowSafety(!showSafety)} className="mt-4 self-start">{showSafety ? "Hide safety and contact" : "Safety and contact (optional)"}</Button>
        {showSafety ? <motion.section id="story-safety-details" aria-labelledby="report-safety-title" initial={reduceMotion ? false : {opacity:0.86}} animate={{opacity:1}} transition={{duration:reduceMotion ? 0 : 0.2}} className="mt-4 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <h2 id="report-safety-title" className="font-heading text-lg font-bold text-brand-primary">Safety and contact</h2>
          <p className="text-sm text-muted-foreground">You can save what you know now and update it later from your dashboard.</p>
          <SurvivorIntakeFields value={intake} onChange={setIntake} />
        </motion.section> : null}
        <p className="mt-6 text-sm text-muted-foreground">This reflects what I remember so far. I can add more later.</p>
        <Button data-save-exit type="submit" name="intent" value="exit" variant="ghost" disabled={(!canContinue && !hasSavedDraft) || isNavigating} className="mt-2 self-start">Save draft and exit</Button>
        <div className="mt-5 flex flex-col gap-3 pb-8 sm:hidden">
          <Button
            type="submit"
            disabled={!canContinue || isNavigating}
            loading={isNavigating}
            loadingText="Saving your story…"
            className="min-w-[220px]"
          >
            Confirm and continue
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
          <Link
            href={draftId ? `/survivor/reports/new?caseId=${draftId}` : "/survivor/reports/new"}
            className={buttonVariants({
              variant: "outline",
              className:
                "min-w-28 border-border bg-card text-foreground hover:border-brand-primary hover:text-brand-primary",
            })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Back
          </Link>
        </div>
        <div className="mt-5 hidden items-center justify-between pb-8 sm:flex">
          <Link
            href={draftId ? `/survivor/reports/new?caseId=${draftId}` : "/survivor/reports/new"}
            className={buttonVariants({
              variant: "outline",
              className:
                "min-w-28 border-border bg-card text-foreground hover:border-brand-primary hover:text-brand-primary",
            })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Back
          </Link>
          <Button
            type="submit"
            disabled={!canContinue || isNavigating}
            loading={isNavigating}
            loadingText="Saving your story…"
            className="min-w-[220px]"
          >
            Confirm and continue
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
        </fieldset>
      </form>

      <Dialog
        open={voiceOpen}
        onOpenChange={(open) => {
          if (!voiceBusy) setVoiceOpen(open);
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-[440px] gap-5 overflow-y-auto p-6 sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-brand-primary">
              Speak in your own words
            </DialogTitle>
            <DialogDescription className="leading-6">
              An external AI service transcribes your recording. The transcript may include personal details you say aloud. You can type your story instead.
            </DialogDescription>
          </DialogHeader>

          <VoiceDictation caseId={draftId} onBusyChange={setVoiceBusy} onClose={() => setVoiceOpen(false)} getDraftInput={() => {
            const values = getValues();
            if (!values.testimony.trim()) return undefined;
            return { testimony: values.testimony, happened_at: values.happenedAt || null, platforms: values.platforms,
              involved_people: values.involvedPeople, is_recurring: values.isRecurring,
              share_with_lawyer: values.shareWithLawyer, recording_ids: recordingIds,
              story_confirmed: false, expected_story_version: storyVersion };
          }} onSaved={(receipt) => {
            setDraftId(receipt.case_id!); setStoryVersion(receipt.story_version);
            setHasSavedDraft(true);
            setRecordingIds(ids => [...new Set([...ids, receipt.id])]);
            window.history.replaceState(null, "", `?caseId=${receipt.case_id}`);
            setVoiceOpen(false);
          }} />
        </DialogContent>
      </Dialog>
    </motion.section>
  );
}
