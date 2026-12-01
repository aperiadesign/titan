import Link from "next/link"
import { notFound } from "next/navigation"

import { Badge } from "aperia-ds5"
import { PageHeader } from "aperia-ds5"
import { RecordLink } from "aperia-ds5/data-table"
import { Card, CardContent, CardHeader, CardTitle } from "aperia-ds5"
import { cn } from "@/lib/utils"
import { QUEUES, alertsForQueue, getQueue } from "@/lib/data"
import { reportHref } from "@/lib/routes"
import { McLogo } from "@/components/titan/mc-logo"
import { dqAssignmentFor } from "@/lib/dq-assignments"
import { FiltersTable, ParametersTable } from "./assignment-tables"
import { greenBadge } from "./styles"

export function generateStaticParams() {
  return QUEUES.map((q) => ({ queueId: q.id }))
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-sm">{children}</span>
    </div>
  )
}

/** A titled card. A table goes straight in it (`table`), so it runs to the card's edges; other content is padded. */
function Section({ title, table, children }: { title: string; table?: boolean; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      {table ? children : <CardContent className="flex flex-col gap-2">{children}</CardContent>}
    </Card>
  )
}

/** DQ Assignment detail: read only, exactly what the assignment's DMN upload defines (Aperia sets it up; no one edits it here). */
export default async function DqAssignmentPage({ params }: { params: Promise<{ queueId: string }> }) {
  const { queueId } = await params
  const queue = getQueue(queueId)
  const a = dqAssignmentFor(queueId)
  if (!queue || !a) notFound()
  const enabled = a.parameters.filter((p) => p.enabled)

  return (
    <>
      <PageHeader
        title={queue.name}
        media={queue.poweredBy === "Mastercard" ? <McLogo className="h-8" /> : undefined}
        properties={[
          ["Status", <Badge key="status" className={greenBadge}>{a.status}</Badge>],
          // The count opens the queue's Alerted Merchants.
          [
            "Alerted Merchants",
            <RecordLink key="alerted" asChild>
              <Link href={reportHref(queueId)}>{alertsForQueue(queueId).length}</Link>
            </RecordLink>,
          ],
        ]}
      />

      <Section title="Assignment Information">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          <Field label="Assignment ID">{a.assignmentId}</Field>
          <Field label="Queue Type">{a.queueType}</Field>
          <Field label="Start Date">{a.startDate}</Field>
          <Field label="Expiration Date">{a.expirationDate}</Field>
        </div>
      </Section>

      <Section title="Queue Assignment Filters" table>
        <FiltersTable filters={a.filters} />
      </Section>

      <Section title="MC Signals" table>
        <ParametersTable parameters={a.parameters} />
      </Section>

      <Section title="Match Logic">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          <Field label="Match Logic">{a.matchLogic}</Field>
          <Field label="Rule" className="md:col-span-3">Alert when any one enabled MC signal fires ({enabled.map((p) => p.code).join(", ")})</Field>
        </div>
      </Section>
    </>
  )
}
