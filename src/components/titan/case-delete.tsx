"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  ReasonTooltip,
  toast,
} from "aperia-ds5"
import { CURRENT_USER } from "@/lib/data"
import { canDeleteCase, type RiskCase } from "@/lib/cases"
import { useTitan } from "@/lib/store"

/**
 * A case's Delete, confirmed (aperia-ds5 Confirmations and Delete): a case made in VisionWeb or here alike, as the
 * user's VisionWeb case permissions allow; for anyone else it shows disabled and says why, as Edit Case does.
 * `onDeleted` takes users back to where the case was listed.
 */
export function DeleteCaseButton({ mid, c, onDeleted }: { mid: string; c: RiskCase; onDeleted: () => void }) {
  const { deleteCase } = useTitan()
  const allowed = canDeleteCase(c, CURRENT_USER.name)
  return (
    <AlertDialog>
      <ReasonTooltip reason={allowed ? undefined : `Only ${c.createdBy} can delete this case.`}>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" disabled={!allowed}>
            Delete Case
          </Button>
        </AlertDialogTrigger>
      </ReasonTooltip>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Delete Case</AlertDialogTitle>
          <AlertDialogDescription>This permanently deletes case {c.id} from Aperia Risk and VisionWeb.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              deleteCase(mid, c.id)
              onDeleted()
              toast.success("Case deleted.")
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
