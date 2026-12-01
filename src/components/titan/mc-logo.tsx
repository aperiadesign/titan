import { cn } from "@/lib/utils"

/** The Mastercard mark before a queue powered by Mastercard: two overlapping circles, read aloud as "Mastercard". */
export function McLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 20" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mastercard" className={cn("h-[13px] w-auto shrink-0", className)}>
      <circle cx="10" cy="10" r="10" fill="#EB001B" />
      <circle cx="22" cy="10" r="10" fill="#F79E1B" />
      <path d="M16 2a10 10 0 0 1 0 16a10 10 0 0 1 0-16z" fill="#FF5F00" />
    </svg>
  )
}
