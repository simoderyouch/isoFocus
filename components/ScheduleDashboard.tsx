"use client";

import { getCurrentWindow } from "@tauri-apps/api/window";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  GripHorizontal,
  Plus,
  X
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ScheduleCard } from "@/components/ScheduleCard";
import {
  calculateDaysLeft,
  getCalendarDays,
  isScheduleEvent,
  toDateKey,
  type ScheduleEvent
} from "@/lib/schedule";

const STORAGE_KEY = "isofocus.schedule";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; events: ScheduleEvent[] }
  | { status: "error"; message: string };

type DraftEvent = {
  id?: string;
  name: string;
  type: ScheduleEvent["type"];
  date: string;
};

export function ScheduleDashboard() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [draft, setDraft] = useState<DraftEvent | null>(null);
  const today = useMemo(() => new Date(), []);
  const [viewDate, setViewDate] = useState(() => new Date());
  const calendarDays = useMemo(() => getCalendarDays(viewDate, today), [today, viewDate]);

  useEffect(() => {
    let cancelled = false;

    async function loadSchedule() {
      try {
        const savedSchedule = window.localStorage.getItem(STORAGE_KEY);
        if (savedSchedule) {
          const data: unknown = JSON.parse(savedSchedule);
          if (Array.isArray(data)) {
            const events = data.filter(isScheduleEvent);
            if (!cancelled) {
              setState({ status: "ready", events });
            }
            return;
          }
        }

        const response = await fetch("/schedule.json", { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`schedule.json returned ${response.status}`);
        }

        const data: unknown = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("schedule.json must contain an array of events");
        }

        const events = data.filter(isScheduleEvent);
        if (!cancelled) {
          setState({ status: "ready", events });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "Unable to load schedule"
          });
        }
      }
    }

    loadSchedule();

    return () => {
      cancelled = true;
    };
  }, []);

  const events = state.status === "ready" ? state.events : [];

  const eventsByDate = useMemo(() => {
    return events.reduce<Record<string, Set<ScheduleEvent["type"]>>>((map, event) => {
      map[event.date] ??= new Set();
      map[event.date].add(event.type);
      return map;
    }, {});
  }, [events]);

  const upcoming = useMemo(() => {
    return [...events]
      .map((event) => ({
        event,
        daysLeft: calculateDaysLeft(event.date)
      }))
      .filter(({ daysLeft }) => daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .map(({ event }) => event);
  }, [events]);

  function persistEvents(nextEvents: ScheduleEvent[]) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEvents));
    setState({ status: "ready", events: nextEvents });
  }

  function openNewEvent() {
    setDraft({
      name: "",
      type: "project",
      date: toDateKey(today)
    });
  }

  function openEditEvent(event: ScheduleEvent) {
    setDraft(event);
  }

  function deleteEvent(eventId: string) {
    persistEvents(events.filter((event) => event.id !== eventId));
  }

  function saveDraft(event: DraftEvent) {
    const normalizedName = event.name.trim();
    if (!normalizedName || !event.date) {
      return;
    }

    const nextEvent: ScheduleEvent = {
      id: event.id ?? createEventId(normalizedName, event.date),
      name: normalizedName,
      type: event.type,
      date: event.date
    };

    const exists = events.some((item) => item.id === nextEvent.id);
    const nextEvents = exists
      ? events.map((item) => (item.id === nextEvent.id ? nextEvent : item))
      : [...events, nextEvent];

    persistEvents(nextEvents);
    setDraft(null);
  }

  function moveMonth(direction: -1 | 1) {
    setViewDate((current) => {
      return new Date(current.getFullYear(), current.getMonth() + direction, 1);
    });
  }

  function moveYear(direction: -1 | 1) {
    setViewDate((current) => {
      return new Date(current.getFullYear() + direction, current.getMonth(), 1);
    });
  }

  function resetToToday() {
    setViewDate(new Date());
  }

  function startWidgetDrag() {
    try {
      void getCurrentWindow().startDragging();
    } catch {
      // Browser preview cannot drag a native Tauri window.
    }
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-transparent p-3">
      <motion.section
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 100, damping: 20 }}
        className="relative flex h-[576px] w-[326px] flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-950/[0.78] p-5 shadow-glass"
      >
        <header className="flex items-start justify-between">
          <button
            type="button"
            data-tauri-drag-region
            onPointerDown={startWidgetDrag}
            className="group -ml-1 rounded-2xl px-1 text-left cursor-move active:scale-[0.99]"
            aria-label="Move widget"
            title="Move widget"
          >
            <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-slate-400 transition group-hover:text-slate-200">
              <GripHorizontal size={14} strokeWidth={1.8} />
              <span>isoFocus</span>
            </p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-50">
              {new Intl.DateTimeFormat("en", {
                month: "long",
                year: "numeric"
              }).format(viewDate)}
            </h1>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openNewEvent}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200/20 bg-emerald-300 text-slate-950 shadow-[0_10px_28px_-18px_rgba(110,231,183,0.9)] transition hover:bg-emerald-200 active:scale-95"
              aria-label="Add schedule item"
            >
              <Plus size={18} strokeWidth={2} />
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.07] text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <CalendarDays size={18} strokeWidth={1.8} />
            </div>
          </div>
        </header>

        <section className="mt-4 shrink-0">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <IconButton label="Previous year" onClick={() => moveYear(-1)}>
                <ChevronLeft size={12} strokeWidth={2} />
                <ChevronLeft className="-ml-2" size={12} strokeWidth={2} />
              </IconButton>
              <IconButton label="Previous month" onClick={() => moveMonth(-1)}>
                <ChevronLeft size={15} strokeWidth={2} />
              </IconButton>
            </div>
            <button
              type="button"
              onClick={resetToToday}
              className="h-8 rounded-full border border-white/10 bg-white/[0.06] px-3 text-[11px] font-medium uppercase tracking-[0.13em] text-slate-300 transition hover:bg-white/10 hover:text-slate-50 active:scale-95"
            >
              Today
            </button>
            <div className="flex items-center gap-1.5">
              <IconButton label="Next month" onClick={() => moveMonth(1)}>
                <ChevronRight size={15} strokeWidth={2} />
              </IconButton>
              <IconButton label="Next year" onClick={() => moveYear(1)}>
                <ChevronRight size={12} strokeWidth={2} />
                <ChevronRight className="-ml-2" size={12} strokeWidth={2} />
              </IconButton>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] uppercase tracking-[0.14em] text-slate-500">
            {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
              <span key={`${day}-${index}`}>{day}</span>
            ))}
          </div>

          <div className="mx-0 mt-2 grid w-full grid-cols-7 gap-1">
            {calendarDays.map((day) => {
              const eventTypes = Array.from(eventsByDate[toDateKey(day.date)] ?? []);

              return (
                <CalendarDay
                  key={day.key}
                  date={day.date}
                  inMonth={day.inMonth}
                  isToday={day.isToday}
                  eventTypes={eventTypes}
                />
              );
            })}
          </div>
        </section>

        <section className="mt-4 flex min-h-0 flex-1 flex-col">
          <div className="mb-2 flex items-end justify-between">
            <h2 className="text-sm font-medium tracking-tight text-slate-100">
              Upcoming
            </h2>
            <p className="font-mono text-[11px] text-slate-500">
              {upcoming.length.toString().padStart(2, "0")}
            </p>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pb-3 pr-1 [scrollbar-color:rgba(148,163,184,0.35)_transparent] [scrollbar-width:thin]">
            <AnimatePresence mode="popLayout">
              {state.status === "loading" ? (
                <SkeletonList />
              ) : state.status === "error" ? (
                <InlineState title="Schedule unavailable" detail={state.message} />
              ) : upcoming.length === 0 ? (
                <InlineState title="No upcoming dates" detail="Tap plus to add one." />
              ) : (
                <motion.div
                  className="space-y-2 pb-1"
                  initial="hidden"
                  animate="show"
                  variants={{
                    hidden: {},
                    show: {
                      transition: {
                        staggerChildren: 0.055
                      }
                    }
                  }}
                >
                  {upcoming.map((event, index) => (
                    <ScheduleCard
                      key={event.id}
                      event={event}
                      index={index}
                      onEdit={openEditEvent}
                      onDelete={deleteEvent}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <AnimatePresence>
          {draft ? (
            <ScheduleEditor
              draft={draft}
              onChange={setDraft}
              onCancel={() => setDraft(null)}
              onSave={saveDraft}
            />
          ) : null}
        </AnimatePresence>
      </motion.section>
    </main>
  );
}

function IconButton({
  label,
  onClick,
  children
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-slate-300 transition hover:bg-white/10 hover:text-slate-50 active:scale-95"
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}

function CalendarDay({
  date,
  inMonth,
  isToday,
  eventTypes
}: {
  date: Date;
  inMonth: boolean;
  isToday: boolean;
  eventTypes: ScheduleEvent["type"][];
}) {
  const hasEvents = eventTypes.length > 0;
  const uniqueTypes = eventTypes.slice(0, 3);

  return (
    <div
      className={[
        "relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-[10px] text-[11px] transition-colors",
        inMonth ? "text-slate-200" : "text-slate-500",
        isToday
          ? "bg-slate-50 text-slate-950"
          : "bg-white/[0.035]"
      ].join(" ")}
      title={hasEvents ? `${eventTypes.join(", ")} on ${toDateKey(date)}` : toDateKey(date)}
    >
      {hasEvents ? (
        <>
          <span
            className="absolute inset-0 opacity-80"
            style={getShardBackground(uniqueTypes, isToday)}
          />
          {uniqueTypes.map((type, index) => (
            <span
              key={`${type}-${index}`}
              className="absolute h-5 w-5 rounded-[7px] opacity-90 blur-[0.2px]"
              style={getShardPieceStyle(type, index, isToday)}
            />
          ))}
        </>
      ) : null}
      <span className="relative font-medium">{date.getDate()}</span>
    </div>
  );
}

const calendarTypeStyles = {
  exam: {
    rgb: "56, 189, 248",
    solid: "rgb(56, 189, 248)"
  },
  project: {
    rgb: "52, 211, 153",
    solid: "rgb(52, 211, 153)"
  },
  other: {
    rgb: "251, 191, 36",
    solid: "rgb(251, 191, 36)"
  }
} as const;

function getShardBackground(types: ScheduleEvent["type"][], isToday: boolean) {
  const colors = types.length > 0 ? types : ["other" as const];
  const alpha = isToday ? 0.32 : 0.2;

  if (colors.length === 1) {
    const color = calendarTypeStyles[colors[0]].rgb;
    return {
      background: `linear-gradient(135deg, rgba(${color}, ${alpha}) 0 42%, transparent 43% 100%)`
    };
  }

  const stops = colors
    .map((type, index) => {
      const start = Math.round((index / colors.length) * 100);
      const end = Math.round(((index + 1) / colors.length) * 100);
      return `rgba(${calendarTypeStyles[type].rgb}, ${alpha}) ${start}% ${end}%`;
    })
    .join(", ");

  return {
    background: `linear-gradient(135deg, ${stops})`
  };
}

function getShardPieceStyle(
  type: ScheduleEvent["type"],
  index: number,
  isToday: boolean
) {
  const positions = [
    { top: "-6px", right: "-4px", rotate: "18deg" },
    { bottom: "-7px", left: "7px", rotate: "-22deg" },
    { top: "13px", right: "10px", rotate: "42deg" }
  ];
  const position = positions[index] ?? positions[0];

  return {
    ...position,
    background: isToday ? "rgba(15, 23, 42, 0.42)" : calendarTypeStyles[type].solid,
    clipPath: "polygon(18% 0, 100% 20%, 82% 100%, 0 72%)",
    transform: `rotate(${position.rotate})`
  };
}

function SkeletonList() {
  return (
    <div className="space-y-2">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-[78px] animate-pulse rounded-2xl border border-white/10 bg-white/[0.055]"
        />
      ))}
    </div>
  );
}

function InlineState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4">
      <p className="text-sm font-medium text-slate-100">{title}</p>
      <p className="mt-1 text-xs leading-5 text-slate-400">{detail}</p>
    </div>
  );
}

function ScheduleEditor({
  draft,
  onChange,
  onCancel,
  onSave
}: {
  draft: DraftEvent;
  onChange: (draft: DraftEvent) => void;
  onCancel: () => void;
  onSave: (draft: DraftEvent) => void;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(draft);
  }

  return (
    <motion.div
      className="absolute inset-3 flex items-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        type="button"
        className="absolute inset-0 rounded-3xl bg-slate-950/70"
        aria-label="Close schedule editor"
        onClick={onCancel}
      />
      <motion.form
        onSubmit={handleSubmit}
        initial={{ y: 18, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 18, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 140, damping: 20 }}
        className="relative w-full rounded-3xl border border-white/10 bg-slate-950/90 p-4 shadow-glass"
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-50">
            {draft.id ? "Edit item" : "Add item"}
          </p>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-slate-300 transition hover:bg-white/10 active:scale-95"
            aria-label="Close"
          >
            <X size={15} strokeWidth={1.8} />
          </button>
        </div>

        <label className="block">
          <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
            Name
          </span>
          <input
            value={draft.name}
            onChange={(event) => onChange({ ...draft, name: event.target.value })}
            className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-slate-50 outline-none transition placeholder:text-slate-600 focus:border-emerald-200/35"
            placeholder="Linear Algebra Exam"
            autoFocus
          />
        </label>

        <div className="mt-3 grid grid-cols-[1fr_120px] gap-3">
          <label className="block">
            <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
              Type
            </span>
            <select
              value={draft.type}
              onChange={(event) =>
                onChange({
                  ...draft,
                  type: event.target.value as ScheduleEvent["type"]
                })
              }
              className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-slate-900 px-3 text-sm text-slate-50 outline-none transition focus:border-emerald-200/35"
            >
              <option value="exam">Exam</option>
              <option value="project">Project</option>
              <option value="other">Task</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
              Date
            </span>
            <input
              type="date"
              value={draft.date}
              onChange={(event) => onChange({ ...draft, date: event.target.value })}
              className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-white/[0.06] px-2 text-xs text-slate-50 outline-none transition focus:border-emerald-200/35"
            />
          </label>
        </div>

        <button
          type="submit"
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-300 text-sm font-medium text-slate-950 transition hover:bg-emerald-200 active:scale-[0.98]"
        >
          <Check size={16} strokeWidth={2} />
          Save
        </button>
      </motion.form>
    </motion.div>
  );
}

function createEventId(name: string, date: string) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);

  return `${slug || "event"}-${date}-${Date.now().toString(36)}`;
}
