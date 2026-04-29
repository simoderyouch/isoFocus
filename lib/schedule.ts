export type ScheduleEvent = {
  id: string;
  name: string;
  type: "exam" | "project" | "other";
  date: string;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function isScheduleEvent(value: unknown): value is ScheduleEvent {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.date === "string" &&
    isValidDateOnly(candidate.date) &&
    (candidate.type === "exam" ||
      candidate.type === "project" ||
      candidate.type === "other")
  );
}

export function calculateDaysLeft(eventDate: string, fromDate = new Date()) {
  const target = parseDateOnly(eventDate);
  const today = startOfLocalDay(fromDate);

  return Math.round((target.getTime() - today.getTime()) / DAY_IN_MS);
}

export function getCountdownLabel(eventDate: string, fromDate = new Date()) {
  const daysLeft = calculateDaysLeft(eventDate, fromDate);

  if (daysLeft === 0) {
    return {
      value: "D-Day",
      caption: "Today",
      daysLeft,
      isToday: true
    };
  }

  return {
    value: daysLeft.toString(),
    caption: daysLeft === 1 ? "Day left" : "Days left",
    daysLeft,
    isToday: false
  };
}

export function getCalendarDays(currentDate = new Date(), todayDate = new Date()) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const mondayBasedOffset = (firstOfMonth.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - mondayBasedOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      key: date.toISOString(),
      date,
      inMonth: date.getMonth() === month,
      isToday: isSameLocalDay(date, todayDate)
    };
  });
}

export function toDateKey(value: Date) {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isValidDateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = parseDateOnly(value);
  return !Number.isNaN(date.getTime());
}

function parseDateOnly(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfLocalDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function isSameLocalDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
