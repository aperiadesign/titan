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

/** A parameter as text, Mastercard's and VisionWeb's alike: its code, a middle dot, then its name ("P#C2 · MC Score
 * Increase vs. Baseline", "P1 · Bust Out (Zero Batch)"). The code alone when it has no name. */
export const parameterLabel = (code: string) => {
  const name = nameOf(code)
  return name ? `${code} · ${name}` : code
}

/**
 * How Titan shows a parameter, everywhere: its code · name, then a help mark whose tooltip holds its definition, as
 * the code alone means nothing to most users (owner, 2026-12-18; scripts/parameter-name.test.mjs).
 */
export function ParameterCode({ code, className }: { code: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span>{parameterLabel(code)}</span>
      <ParameterHelp code={code} />
    </span>
  )
}

/** The help mark: the parameter's definition, under its code and name. Only ParameterCode uses it. */
function ParameterHelp({ code }: { code: string }) {
  const text = definitionOf(code)
  if (!text) return null
  return (
    <HelpMark label={`${parameterLabel(code)}, definition`} title={parameterLabel(code)}>
      {text}
    </HelpMark>
  )
}

/**
 * Titan's one way to give a value more information (owner, 2026-12-11): a question mark beside it whose tooltip holds
 * it, as users may not know to hover a text. A title on the tooltip's first line when given, the information below.
 */
export function HelpMark({ label, title, children }: { label: string; title?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="text-muted-foreground rounded-sm align-middle outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <CircleHelp className="size-3.5" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        {/* One block, so the title sits above the information: the tooltip lays its children out in a row. */}
        <div>
          {/* A line's space between the title and the information, so the title reads as the tooltip's title. */}
          {title && <div className="mb-2 font-medium">{title}</div>}
          {children}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}
