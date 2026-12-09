"use client";

import { CalendarBlankIcon } from "@phosphor-icons/react";
import { isValid, parse } from "date-fns";
import { useState } from "react";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type TimelineDatePickerProps = {
  dateLabel: string;
  eventTitle: string;
  onChange: (date: Date) => void;
};

function calendarStart(dateLabel: string) {
  const exactDate = parse(dateLabel, "dd MMM yyyy", new Date());
  if (isValid(exactDate)) return { month: exactDate, selected: exactDate };

  const approximateMonth = parse(
    dateLabel.replace(/^Around\s+/i, ""),
    "MMM yyyy",
    new Date(),
  );
  if (isValid(approximateMonth)) return { month: approximateMonth };

  return { month: new Date() };
}

export function TimelineDatePicker({
  dateLabel,
  eventTitle,
  onChange,
}: TimelineDatePickerProps) {
  const [open, setOpen] = useState(false);
  const { month, selected } = calendarStart(dateLabel);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`Edit date for ${eventTitle}`}
            className="group/date flex min-h-10 w-full cursor-pointer flex-col items-end rounded-sm text-right hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        }
      >
        <span>{dateLabel}</span>
        <CalendarBlankIcon
          aria-hidden="true"
          className="mt-0.5 size-3.5 opacity-0 transition-opacity group-hover/date:opacity-100 group-focus-within/date:opacity-100"
        />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-2">
        <Calendar
          mode="single"
          defaultMonth={month}
          selected={selected}
          captionLayout="dropdown"
          startMonth={new Date(1900, 0)}
          endMonth={new Date(2100, 11)}
          onSelect={(date) => {
            if (!date) return;
            onChange(date);
            setOpen(false);
          }}
        />
        <p className="px-2 pb-1 text-xs text-muted-foreground">
          Choose a day to update this event&apos;s date.
        </p>
      </PopoverContent>
    </Popover>
  );
}
