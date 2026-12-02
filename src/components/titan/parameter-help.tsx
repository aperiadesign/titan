"use client"

import { CircleHelp } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { VW_PARAMETERS, type ParamCode } from "@/lib/data"
import { MC_CATCHES } from "@/lib/dq-checks"

/** What a parameter catches: the spec's line for a Mastercard parameter, VisionWeb's description for a VisionWeb one. */
export const catchesFor = (code: string) => MC_CATCHES[code as ParamCode] ?? VW_PARAMETERS[code]?.description

/**
 * A help mark after a parameter's code or name: what the parameter catches, on hover or focus, so users learn it where
 * they read the parameter (DQ Details, Queue Assignment).
 */
export function ParameterHelp({ code }: { code: string }) {
  const text = catchesFor(code)
  if (!text) return null
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`What ${code} catches`}
          className="text-muted-foreground rounded-sm align-middle outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <CircleHelp className="size-3.5" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{text}</TooltipContent>
    </Tooltip>
  )
}
