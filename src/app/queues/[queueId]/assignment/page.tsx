import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Store } from "lucide-react"

import { Badge, Button } from "aperia-ds5"
import { PageHeader } from "aperia-ds5"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "aperia-ds5"
import { SortSlot, SortSlotTarget } from "@/components/titan/heading-sort"
import { cn } from "@/lib/utils"
import { QUEUES, alertsForQueue, getQueue } from "@/lib/data"
import { reportHref } from "@/lib/routes"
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
  const card = (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {/* A table's Sort sits in its card's header. */}
        {table && (
          <CardAction>
            <SortSlotTarget />
          </CardAction>
        )}
      </CardHeader>
      {table ? children : <CardContent className="flex flex-col gap-2">{children}</CardContent>}
    </Card>
  )
  return table ? <SortSlot>{card}</SortSlot> : card
}

/** The tab title: Queue Assignment, of the queue. */
export async function generateMetadata({ params }: { params: Promise<{ queueId: string }> }): Promise<Metadata> {
  const { queueId } = await params
  return { title: `Queue Assignment · ${getQueue(queueId)?.name ?? "Queue"}` }
}

/** A queue's Queue Assignment, its settings: read only, exactly what the assignment's DMN upload defines (Aperia sets
 * it up; no one edits it here), or for a VisionWeb queue what VisionWeb sets. */
export default async function DqAssignmentPage({ params }: { params: Promise<{ queueId: string }> }) {
  const { queueId } = await params
  const queue = getQueue(queueId)
  const a = dqAssignmentFor(queueId)
  if (!queue || !a) notFound()
  const enabled = a.parameters.filter((p) => p.enabled)
  const mastercard = queue.source === "Mastercard"

  return (
    <>
      {/* The queue's settings, under the queue's page: the breadcrumb names the queue, so the title names the page. */}
      <PageHeader
        title="Queue Assignment"
        actions={
          // Back to the queue's merchants, named for the page it opens, as the queue's page has Queue Assignment; the sidebar's Alerted Merchants icon.
          <Button variant="outline" asChild>
            <Link href={reportHref(queueId)}>
              <Store data-icon="inline-start" />
              Alerted Merchants
            </Link>
          </Button>
        }
        properties={[
          ["Status", <Badge key="status" className={greenBadge}>{a.status}</Badge>],
          // A plain count: Alerted Merchants, in the actions, opens them (one place for each action).
          ["Alerted Merchants", <span key="alerted" className="tabular-nums">{alertsForQueue(queueId).length}</span>],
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

      <Section title={mastercard ? "MC Parameters" : "VW Parameters"} table>
        <ParametersTable parameters={a.parameters} source={queue.source} />
      </Section>

      <Section title="Match Logic">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          <Field label="Match Logic">{a.matchLogic}</Field>
          <Field label="Rule" className="md:col-span-3">Alert when any one enabled {mastercard ? "MC" : "VW"} parameter meets its Parameter Indicator ({enabled.map((p) => p.code).join(", ")})</Field>
        </div>
      </Section>
    </>
  )
}
