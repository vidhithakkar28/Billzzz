import { cn } from "@/lib/utils";

/**
 * Wordmark only — no icon. Six icon attempts in a row (letterform badge,
 * illustrative receipt, medallion/seal, embossed coin) all got rejected;
 * dropping the icon removes that failure mode entirely rather than trying a
 * seventh variation. A real mark can be dropped in later once one exists.
 */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span
      className={cn(
        "font-wordmark inline-flex items-center text-2xl font-extrabold tracking-tight",
        inverted ? "text-white" : "text-ink",
        className,
      )}
    >
      Billzzz
    </span>
  );
}
