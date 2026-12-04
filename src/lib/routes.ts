/** Page addresses, shared by server and client components. */

/** A queue's Queue Assignment (its settings), opened from the queue's page and from its row on Queues. */
export const assignmentHref = (queueId: string) => `/queues/${queueId}/assignment`

/** A queue's own page, its alerted merchants, optionally opened on one status tab. A queue's name always opens it. */
export const reportHref = (queueId: string, status?: string) => `/queues/${queueId}${status ? `?status=${status}` : ""}`


/*
 * The app's structure, as a breadcrumb would read it, though Titan shows none: every page sits under its parent's
 * address. A merchant opened from a queue sits under that queue, so the sidebar stays on Queues and Back returns there;
 * one opened from Alerted Merchants sits under it. It is the same merchant page at either address.
 */

/** The queue the current page sits under, read from its address: on a queue's page or anything under it. */
export const queueOfPath = (pathname: string): string | undefined => pathname.match(/^\/queues\/([^/?#]+)/)?.[1]

/** A merchant's page, under the queue it is opened from, or under Alerted Merchants. */
export const merchantHref = (mid: string, queueId?: string) =>
  queueId ? `/queues/${queueId}/merchants/${mid}` : `/merchants/${mid}`

/** A case's own page, under its merchant: where a case opens when it does not sit in a pane beside the merchant. */
export const caseHref = (mid: string, caseId: string, queueId?: string) => `${merchantHref(mid, queueId)}/cases/${caseId}`

/** The merchant's page with a case open in the pane beside it: in the address, so Back closes the pane. */
export const casePaneHref = (mid: string, caseId: string, queueId?: string) =>
  `${merchantHref(mid, queueId)}?case=${encodeURIComponent(caseId)}`

/** The sidebar entry a page sits under: the first part of its address. */
export const sectionOf = (pathname: string) => `/${pathname.split("/")[1] ?? ""}`
