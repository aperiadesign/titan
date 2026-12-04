"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { useTitan } from "@/lib/store"
import { casePaneHref, merchantHref, queueOfPath } from "@/lib/routes"

/**
 * The case open beside a merchant lives in the merchant page's address (?case=), so the browser's Back closes it,
 * Forward opens it again, and a shared link opens the merchant with the case beside it.
 */
export function useCasePane(mid: string) {
  const router = useRouter()
  const queueId = queueOfPath(usePathname())
  return React.useMemo(
    () => ({
      open: (id: string) => router.push(casePaneHref(mid, id, queueId), { scroll: false }),
      close: () => router.push(merchantHref(mid, queueId), { scroll: false }),
    }),
    [router, mid, queueId]
  )
}

/** Reads ?case= on a merchant's page into the store, where the panes read it; leaving the page closes the pane. */
function Sync({ mid }: { mid: string }) {
  const id = useSearchParams().get("case")
  const { setCasePane } = useTitan()
  React.useEffect(() => {
    setCasePane(id ? { mid, id } : null)
    return () => setCasePane(null)
  }, [mid, id, setCasePane])
  return null
}

/** Put once on a merchant's page. Its own Suspense boundary, as reading the address needs one on a prerendered page. */
export function CasePaneFromAddress({ mid }: { mid: string }) {
  return (
    <React.Suspense fallback={null}>
      <Sync mid={mid} />
    </React.Suspense>
  )
}
