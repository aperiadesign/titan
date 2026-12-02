import Image from "next/image"

import { cn } from "@/lib/utils"
import type { Queue } from "@/lib/data"
import { McLogo } from "./mc-logo"

/**
 * The VisionWeb mark before a VisionWeb queue: VisionWeb's "VW" tile (public/brand/visionweb-logo.png), read aloud as
 * "VisionWeb". 16px square by default; `className` sets another size, such as `size-8` in a page header.
 */
export function VwLogo({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/visionweb-logo.png"
      alt="VisionWeb"
      width={256}
      height={256}
      className={cn("size-4 shrink-0 rounded-sm", className)}
    />
  )
}

/** A system's mark beside a line of its own, such as a merchant's Mastercard or VisionWeb parameters: the VisionWeb
 * tile in a slot as wide as the Mastercard mark, so the text after either lines up. */
export function SourceLogo({ source }: { source: Queue["source"] }) {
  if (source === "Mastercard") return <McLogo />
  return (
    <span className="inline-flex w-[21px] shrink-0">
      <VwLogo />
    </span>
  )
}

/**
 * The mark of the system that triggers a queue: Mastercard's or VisionWeb's. Beside a name in a list, the VisionWeb
 * tile sits at the start of a slot as wide as the Mastercard mark, so the names after either mark line up.
 */
export function QueueSourceLogo({
  queue,
  className,
  size = "inline",
}: {
  queue: Queue | undefined
  className?: string
  /** `inline` beside a name in text; `small` beside a line of small text, such as a note's queue; `header` as a page
   * header's picture. */
  size?: "inline" | "small" | "header"
}) {
  if (queue?.source === "Mastercard")
    return <McLogo className={cn(size === "header" && "h-8", size === "small" && "h-2.5", className)} />
  if (queue?.source !== "VisionWeb") return null
  if (size === "header") return <VwLogo className={cn("size-8", className)} />
  if (size === "small") return <VwLogo className={cn("size-3", className)} />
  return (
    <span className={cn("inline-flex w-[21px] shrink-0", className)}>
      <VwLogo />
    </span>
  )
}
