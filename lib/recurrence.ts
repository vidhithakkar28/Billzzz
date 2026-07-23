import { addMonths, addWeeks, addYears } from "date-fns";
import type { RecurrenceInterval } from "@/types/database";

export function nextRecurrenceDate(from: Date, interval: RecurrenceInterval): Date {
  switch (interval) {
    case "weekly":
      return addWeeks(from, 1);
    case "monthly":
      return addMonths(from, 1);
    case "quarterly":
      return addMonths(from, 3);
    case "yearly":
      return addYears(from, 1);
  }
}
