"use client";

import { useCallback, useSyncExternalStore } from "react";
import { addDaysISO } from "@/lib/dates";
import { medicationRefillReminderFor } from "@/lib/reminders";

const STORAGE_KEY = "mc-medication-refill-dismissed-weekend";
const CHANGE_EVENT = "mc-medication-refill-reminder-change";
let volatileAcknowledgedWeekend = "";

function readAcknowledgedWeekend(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? volatileAcknowledgedWeekend;
  } catch {
    return volatileAcknowledgedWeekend;
  }
}

function subscribe(onChange: () => void): () => void {
  function onStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY) onChange();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function acknowledgeWeekend(weekend: string) {
  volatileAcknowledgedWeekend = weekend;
  try {
    window.localStorage.setItem(STORAGE_KEY, weekend);
  } catch {
    // The reminder still closes for this document through the custom event.
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: weekend }));
}

export function useMedicationRefillReminder(date: string) {
  const acknowledgedWeekend = useSyncExternalStore(subscribe, readAcknowledgedWeekend, () => "");
  const reminder = /^\d{4}-\d{2}-\d{2}$/.test(date) ? medicationRefillReminderFor(date) : null;
  const weekend = reminder ? addDaysISO(date, reminder.day === "Sunday" ? -1 : 0) : "";
  const visibleReminder = weekend === acknowledgedWeekend ? null : reminder;

  const acknowledge = useCallback(() => {
    if (weekend) acknowledgeWeekend(weekend);
  }, [weekend]);

  return { reminder: visibleReminder, acknowledge };
}
