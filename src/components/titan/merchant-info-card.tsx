"use client"

import * as React from "react"

import { Badge, Card, CardContent, CardHeader, CardTitle, Tabs, TabsContent, TabsList, TabsTrigger } from "aperia-ds5"
import { money } from "aperia-ds5/format"
import { DetailRow, DetailSection } from "@/components/recipes/detail-section"
import { MERCHANT_INFO, type Merchant } from "@/lib/data"
import { VwLogo } from "./vw-logo"

/** A missing value: a muted em dash. */
const Empty = () => <span className="text-muted-foreground">—</span>

/** A value, or the em dash when VisionWeb has none. */
const show = (v: React.ReactNode) => (v === undefined || v === null || v === "" ? <Empty /> : v)

/**
 * Facts about the merchant, beside the MC Score: its Risk Profile and its Account Details, as VisionWeb's Risk Report
 * shows them, read only. Only VisionWeb's own score carries its mark; the account facts are the merchant's. Rows are aperia-ds5's
 * detail-section recipe.
 */
export function MerchantInfoCard({ merchant }: { merchant: Merchant }) {
  const info = MERCHANT_INFO[merchant.mid]
  const [tab, setTab] = React.useState("profile")
  if (!info) return null
  const { riskProfile: r, account: a } = info
  return (
    <Card>
      <CardHeader>
        <CardTitle>Merchant Information</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="profile">Risk Profile</TabsTrigger>
            <TabsTrigger value="account">Account Details</TabsTrigger>
          </TabsList>
          <TabsContent value="profile">
            <DetailSection>
              {/* VisionWeb's own score, with its mark, as the MC Score shows Mastercard's. */}
              <DetailRow label="VW Risk Score" wide>
                <span className="inline-flex items-center gap-1.5 align-top">
                  <VwLogo />
                  <span className="tabular-nums">{r.riskScore}</span>
                </span>
                <span className="text-muted-foreground"> /100</span>
              </DetailRow>
              <DetailRow label="Risk Level">{r.riskLevel}</DetailRow>
              <DetailRow label="Status">
                <Badge variant="secondary">{r.status}</Badge>
              </DetailRow>
              <DetailRow label="Watch">{r.watch ? "Yes" : "No"}</DetailRow>
              <DetailRow label="Multi-Watch">{r.multiWatch}</DetailRow>
              <DetailRow label="Profile">{r.profile}</DetailRow>
              <DetailRow label="Classification">{show(r.classification)}</DetailRow>
              <DetailRow label="Multiplier">{show(r.multiplier)}</DetailRow>
              <DetailRow label="# Worked">{r.worked}</DetailRow>
              <DetailRow label="# Parameters Worked">{r.parametersWorked}</DetailRow>
              <DetailRow label="Worked in 30 Days">{show(r.workedIn30Days)}</DetailRow>
            </DetailSection>
          </TabsContent>
          <TabsContent value="account">
            <DetailSection>
              {/* The MCC with its category, which the page header leaves out to stay short. "MCC", as the header and the
                  tables name it (VisionWeb's Risk Report says SIC/MCC). */}
              <DetailRow label="MCC" wide>{`${a.sicMcc} ${merchant.mccDescription}`}</DetailRow>
              <DetailRow label="Boarded">{merchant.boarded}</DetailRow>
              <DetailRow label="Owner" wide>{show(a.owner)}</DetailRow>
              <DetailRow label="Phone">{show(a.phone)}</DetailRow>
              <DetailRow label="Address" wide>{show(a.address)}</DetailRow>
              <DetailRow label="URL" wide>{show(a.url)}</DetailRow>
              <DetailRow label="First Batch Date">{show(a.firstBatchDate)}</DetailRow>
              <DetailRow label="First Batch Amount">
                {a.firstBatchAmount === undefined ? <Empty /> : money(a.firstBatchAmount)}
              </DetailRow>
              <DetailRow label="Last Batch">{show(a.lastBatch)}</DetailRow>
              <DetailRow label="Last Statement">{show(a.lastStatement)}</DetailRow>
              <DetailRow label="Adv. Deposit %">{show(a.advanceDepositPct)}</DetailRow>
              <DetailRow label="Reserve Indicator">{show(a.reserveIndicator)}</DetailRow>
              <DetailRow label="Reserve Target">{a.reserveTarget === undefined ? <Empty /> : money(a.reserveTarget)}</DetailRow>
            </DetailSection>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
