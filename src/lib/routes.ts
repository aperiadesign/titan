/** Page addresses, shared by server and client components. */

/** A queue's Queue Assignment (its settings), opened from the queue's page and from its row on Queues. */
export const assignmentHref = (queueId: string) => `/queues/${queueId}/assignment`

/** A queue's own page, its alerted merchants, optionally opened on one status tab. A queue's name always opens it. */
export const reportHref = (queueId: string, status?: string) => `/queues/${queueId}${status ? `?status=${status}` : ""}`

/** A case's own page, under its merchant: where a case opens when it does not sit in a pane beside the merchant. */
export const caseHref = (mid: string, caseId: string) => `/merchants/${mid}/cases/${caseId}`
