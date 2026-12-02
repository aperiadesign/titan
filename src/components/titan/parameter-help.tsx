"use client"

import { CircleHelp } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { PARAMETERS, VW_PARAMETERS, type ParamCode } from "@/lib/data"
import { MC_DEFINITIONS } from "@/lib/dq-checks"
import { cn } from "@/lib/utils"

/** A parameter's definition: its doc's for a Mastercard parameter (docs/mastercard-parameters), VisionWeb's description
 * for a VisionWeb one. */
export const definitionOf = (code: string) => MC_DEFINITIONS[code as ParamCode] ?? VW_PARAMETERS[code]?.description

/** A parameter's name: Mastercard's P#C parameters from Titan's list, VisionWeb's from VisionWeb's. */
export const nameOf = (code: string) => PARAMETERS[code as ParamCode]?.name ?? VW_PARAMETERS[code]?.name

/**
 * How Titan shows a parameter, everywhere: its code, then a help mark whose tooltip holds its name and definition. The
 * name never sits in the row, so a long one never crowds it, and a parameter reads the same in every list (the
 * Parameters popup, DQ Details, Queue Assignment).
 */
export function ParameterCode({ code, className }: { code: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {code}
      <ParameterHelp code={code} />
    </span>
  )
}

/** The help mark: the parameter's name on the tooltip's first line, its definition below. Only ParameterCode uses it. */
function ParameterHelp({ code }: { code: string }) {
  const text = definitionOf(code)
  const name = nameOf(code)
  if (!text && !name) return null
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`${code}${name ? ` ${name}` : ""}, definition`}
          className="text-muted-foreground rounded-sm align-middle outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <CircleHelp className="size-3.5" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        {/* One block, so the name sits above the definition: the tooltip lays its children out in a row. */}
        <div>
          {/* A line's space between the name and the definition, so the name reads as the tooltip's title. */}
          {name && <div className="mb-2 font-medium">{name}</div>}
          {text}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}
