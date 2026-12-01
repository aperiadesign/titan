/** Page addresses, shared by server and client components. */

/** A queue's name always opens its Queue Assignment. */
export const assignmentHref = (queueId: string) => `/queues/${queueId}/assignment`

/** A queue's alerted merchants report, optionally opened on one status tab. */
export const reportHref = (queueId: string, status?: string) => `/queues/${queueId}${status ? `?status=${status}` : ""}`
