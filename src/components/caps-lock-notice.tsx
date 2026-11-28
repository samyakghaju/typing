import { ArrowBigUp } from "lucide-react";

/** Small warning pill shown while Caps Lock is on */
export function CapsLockNotice({ className = "" }: { className?: string }) {
  return (
    <span
      role="status"
      className={`fade inline-flex h-7 items-center gap-1.5 rounded-lg border border-accent/50 bg-card px-2.5 text-[13px] leading-none font-medium text-accent ${className}`}
    >
      <ArrowBigUp size={15} strokeWidth={1.75} />
      Caps Lock is on
    </span>
  );
}
