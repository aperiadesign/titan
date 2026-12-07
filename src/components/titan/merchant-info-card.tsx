"use client"

import * as React from "react"

import { Badge, Card, CardContent, CardHeader, CardTitle, Tabs, TabsContent, TabsList, TabsTrigger } from "aperia-ds5"
import { money } from "aperia-ds5/format"
import { DetailRow, DetailSection } from "@/components/recipes/detail-section"
import { MERCHANT_INFO, type Merchant } from "@/lib/data"
import { MEANING_BADGE } from "./badges"

/** A missing value: a muted em dash. */
const Empty = () => <span className="text-muted-foreground">—</span>

/** A value, or the em dash when VisionWeb has none. */
const show = (v: React.ReactNode) => (v === undefined || v === null || v === "" ? <Empty /> : v)

/**
 * Facts about the merchant, beside the MC Score: its Risk Profile and its Account Details, read only. Rows are
 * aperia-ds5's detail-section recipe.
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
              <DetailRow label="Watch">{r.watch ? "Yes" : "No"}</DetailRow>
              <DetailRow label="Multi-Watch">{r.multiWatch}</DetailRow>
              <DetailRow label="Profile">{r.profile}</DetailRow>
              <DetailRow label="Classification">{show(r.classification)}</DetailRow>
              <DetailRow label="Multiplier">{show(r.multiplier)}</DetailRow>
              {/* How many times the merchant was worked in the last 30 days: a row of its own, so its label shows in full. */}
              <DetailRow label="Times Worked (Last 30 Days)" wide>{show(r.workedIn30Days)}</DetailRow>
            </DetailSection>
          </TabsContent>
          <TabsContent value="account">
            <DetailSection>
              {/* Active is grey, so only Inactive draws the eye. */}
              <DetailRow label="Merchant Status" wide>
                <Badge variant="secondary" className={info.status === "Inactive" ? MEANING_BADGE.progress : undefined}>
                  {info.status}
                </Badge>
              </DetailRow>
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
              {/* Last Batch, Last Statement, Adv. Deposit %, Reserve Indicator and Reserve Target are left out for MVP; First
                  Batch stays until its data is confirmed. */}
            </DetailSection>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
