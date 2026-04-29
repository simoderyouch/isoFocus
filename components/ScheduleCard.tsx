"use client";

import { motion } from "framer-motion";
import { BookOpen, Code2, Layers, Pencil, Trash2 } from "lucide-react";
import type { ScheduleEvent } from "@/lib/schedule";
import { getCountdownLabel } from "@/lib/schedule";

type ScheduleCardProps = {
  event: ScheduleEvent;
  index?: number;
  onEdit?: (event: ScheduleEvent) => void;
  onDelete?: (eventId: string) => void;
};

const typeStyles = {
  exam: {
    label: "Exam",
    Icon: BookOpen,
    className: "text-sky-100 bg-sky-400/10 border-sky-200/10"
  },
  project: {
    label: "Project",
    Icon: Code2,
    className: "text-emerald-100 bg-emerald-400/10 border-emerald-200/10"
  },
  other: {
    label: "Task",
    Icon: Layers,
    className: "text-slate-100 bg-white/10 border-white/10"
  }
} as const;

export function ScheduleCard({
  event,
  index = 0,
  onEdit,
  onDelete
}: ScheduleCardProps) {
  const countdown = getCountdownLabel(event.date);
  const type = typeStyles[event.type] ?? typeStyles.other;
  const Icon = type.Icon;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: "spring",
        stiffness: 120,
        damping: 20,
        delay: index * 0.055
      }}
      className="group grid min-h-[60px] grid-cols-[1fr_58px] items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-transform duration-300 active:translate-y-px"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${type.className}`}
            aria-hidden="true"
          >
            <Icon size={13} strokeWidth={1.8} />
          </span>
          <p className="truncate text-[13px] font-medium tracking-tight text-slate-50">
            {event.name}
          </p>
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-[9px] uppercase tracking-[0.14em] text-slate-400">
          <span>{type.label}</span>
          <span className="h-1 w-1 rounded-full bg-slate-500" />
          <time dateTime={event.date}>{formatEventDate(event.date)}</time>
        </div>
        <div className="mt-1 flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit?.(event)}
            className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/10 bg-white/[0.045] text-slate-400 transition hover:bg-white/10 hover:text-slate-100 active:scale-95"
            aria-label={`Edit ${event.name}`}
          >
            <Pencil size={9} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => onDelete?.(event.id)}
            className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/10 bg-white/[0.045] text-slate-400 transition hover:bg-rose-400/10 hover:text-rose-100 active:scale-95"
            aria-label={`Delete ${event.name}`}
          >
            <Trash2 size={9} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      <div className="justify-self-end text-right">
        <motion.p
          className={
            countdown.isToday
              ? "font-mono text-[17px] font-semibold leading-none text-emerald-200"
              : "font-mono text-[23px] font-semibold leading-none text-slate-50"
          }
        >
          {countdown.value}
        </motion.p>
        <p className="mt-0.5 text-[8px] uppercase tracking-[0.11em] text-slate-500">
          {countdown.caption}
        </p>
      </div>
    </motion.article>
  );
}

function formatEventDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric"
  }).format(new Date(`${value}T00:00:00`));
}
