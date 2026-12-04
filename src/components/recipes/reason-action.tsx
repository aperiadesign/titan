import * as React from "react"

import { ReasonTooltip } from "aperia-ds5"

/**
 * A button with its reason (Disabled With a Reason), in a row of buttons such as a sheet's footer or a PageHeader's
 * actions. ReasonTooltip's own wrapper grows to fill its row (flex-1), which pushed a disabled Edit Case to the far
 * start of the footer, away from the others. Here it keeps its button's width beside the others, and on a phone, where
 * the footer stacks its buttons, it fills the row as they do.
 */
export function ReasonAction({ reason, children }: { reason?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col *:*:grow sm:flex-row">
      <ReasonTooltip reason={reason}>{children}</ReasonTooltip>
    </div>
  )
}
