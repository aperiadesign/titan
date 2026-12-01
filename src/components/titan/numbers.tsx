import { formatCurrency, formatSigned } from "@/lib/data"
import { cn } from "@/lib/utils"

/** An amount of money; a negative one reads ($125.50) in the destructive color, as aperia-ds5 Money and Numbers says. */
export function Amount({ value, className }: { value: number; className?: string }) {
  return <span className={cn("tabular-nums", value < 0 && "text-destructive", className)}>{formatCurrency(value)}</span>
}

/** A signed number (+12, -12, +38%); a negative one is in the destructive color. */
export function Signed({ value, suffix = "", className }: { value: number; suffix?: string; className?: string }) {
  return <span className={cn("tabular-nums", value < 0 && "text-destructive", className)}>{formatSigned(value, suffix)}</span>
}
