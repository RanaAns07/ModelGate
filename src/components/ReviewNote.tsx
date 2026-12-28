"use client";

import { HelpCircle, Info } from "lucide-react";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { cn } from "@/lib/utils";

interface ReviewNoteProps {
  question: string;
  kind?: "question" | "note";
  className?: string;
}

export function ReviewNote({
  question,
  kind = "question",
  className,
}: ReviewNoteProps) {
  const showReviewNotes = useGovernanceStore((s) => s.showReviewNotes);
  if (!showReviewNotes) return null;

  const isNote = kind === "note";
  return (
    <span
      className={cn(
        "inline-flex items-start gap-2 rounded-md border border-l-4 px-3 py-1.5 text-xs leading-snug shadow-2xs",
        isNote
          ? "border-amber-300 border-l-amber-500 bg-amber-50 text-amber-950"
          : "border-rose-300 border-l-rose-600 bg-rose-50 text-rose-950",
        className
      )}
    >
      {isNote ? (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      ) : (
        <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
      )}
      <span>
        <span className="font-semibold">
          {isNote ? "Note:" : "To confirm:"}
        </span>{" "}
        {question}
      </span>
    </span>
  );
}
