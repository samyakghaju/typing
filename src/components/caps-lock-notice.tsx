import { ArrowBigUp } from "lucide-react";

/** Small warning pill shown while Caps Lock is on */
export function CapsLockNotice({ className = "" }: { className?: string }) {
  return (
    <span
      role="status"
      className={`materialize inline-flex h-7 items-center gap-1.5 rounded-lg border border-warn/50 bg-card px-2.5 text-[13px] leading-none font-medium text-warn ${className}`}
    >
      <ArrowBigUp size={15} strokeWidth={1.75} />
      Caps Lock is on
    </span>
  );
}
