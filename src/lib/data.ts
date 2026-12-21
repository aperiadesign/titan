import { VW_PARAMETER_LIST } from "./vw-parameters"
import { INITIAL_CASES, caseActivity } from "./cases"

// Mock data for the Titan Foresight prototype (Report Date 10/28/2026).

export type WorkStatus = "unworked" | "wip" | "worked"
/** The order work statuses sort in, everywhere: Unworked, then WIP, then Worked. */
export const WORK_ORDER: WorkStatus[] = ["unworked", "wip", "worked"]

/**
 * Where a merchant's work stands, as three facts users read apart: its Work Status; its Dispositions, once Worked (one or
 * more, such as "Contact Merchant" and "Hold Funds"); and its Assignee: who holds it in WIP, locked to them, or worked it.
 */
export interface WorkState {
  status: WorkStatus
  dispositions?: string[]
  assignee?: string
  /** When on the Report Date it was locked, in WIP, or worked, such as "12:20 PM". */
  at?: string
}

export type ParamCode = "P#C1" | "P#C2" | "P#C5" | "P#C7" | "P#C11"

export interface Parameter {
  code: ParamCode
  name: string
  configured: string
}

export const PARAMETERS: Record<ParamCode, Parameter> = {
  "P#C1": { code: "P#C1", name: "MC Band", configured: "Moves up into High or Critical" },
  "P#C2": { code: "P#C2", name: "MC Score Increase vs. Baseline", configured: "Point increase ≥ 40" },
  "P#C5": { code: "P#C5", name: "Largest Single MC Score Jump", configured: "Single-transaction increase ≥ 30" },
  "P#C7": { code: "P#C7", name: "MC New High", configured: "Points above prior high ≥ 20" },
  "P#C11": { code: "P#C11", name: "Volume and MC Score Increase", configured: "Volume ≥ +150% and Δ ≥ +25" },
}

export const PARAM_ORDER: ParamCode[] = ["P#C2", "P#C5", "P#C1", "P#C7", "P#C11"]

export interface Queue {
  id: string
  name: string
  configuration: string
  effective: string
  /**
   * The system whose parameters trigger the queue. A Mastercard queue alerts on Mastercard's parameters and is worked here
   * (its merchants take a disposition), and shows the Mastercard mark before its name. A VisionWeb queue alerts on
   * VisionWeb's parameters and is worked in VisionWeb, so here it is view only.
   */
  source: QueueSource
}

export type QueueSource = "Mastercard" | "VisionWeb"

/** Whether users work the queue's merchants here, setting each one's disposition: only a Mastercard queue's. */
export const isWorkable = (queue: Queue | undefined) => queue?.source === "Mastercard"

export const QUEUES: Queue[] = [
  {
    id: "mc-default-monitoring",
    name: "DQ-Mastercard Default Monitoring",
    configuration: "DQ-MC-DEFAULT-001 v1.0",
    effective: "10/26/2026 12:00 AM",
    source: "Mastercard",
  },
  {
    id: "mc-critical-band-watch",
    name: "DQ-MC Critical Band Watch",
    configuration: "DQ-MC-CRITICAL-002 v1.2",
    effective: "10/01/2026 12:00 AM",
    source: "Mastercard",
  },
  {
    id: "new-and-ramping",
    name: "DQ-New and Ramping Merchants",
    configuration: "DQ-MC-RAMP-003 v2.0",
    effective: "09/15/2026 12:00 AM",
    source: "Mastercard",
  },
  // VisionWeb's own queues (demo data): users see them here, and work them in VisionWeb.
  {
    id: "vw-volume-spike",
    name: "Volume and Ticket Spike Review",
    configuration: "VW-VOL-014 v3.1",
    effective: "01/12/2026 12:00 AM",
    source: "VisionWeb",
  },
  {
    id: "vw-keyed-foreign",
    name: "Keyed and Foreign Card Review",
    configuration: "VW-KEY-022 v2.4",
    effective: "03/02/2026 12:00 AM",
    source: "VisionWeb",
  },
]

export const REPORT_DATE = "10/28/2026"

export interface ParamActual {
  code: ParamCode
  actual: string
  nextReAlert: string | null
}

export interface ScoreStats {
  lowest: number
  average: number
  highest: number
}

export interface Merchant {
  mid: string
  name: string
  dba: string
  mcc: string
  mccDescription: string
  client: string
  processor: string
  /** The merchant's hierarchy in VisionWeb, top down: its ISO, Sub-ISO and Agent. */
  iso: string
  subIso: string
  agent: string
  boarded: string
  daysSinceBoarding: number
  mcScore: number
  scoreDelta: number
  mcNewHigh: number
  mcJump: number
  volumePct: number
  netAmount: number
  avgNetTicket: number
  largestTxn: number
  mcHighToday: number
  mcScore24hAvg: number
  txnCount: number
  feedHealth: string
  history90d: number
  paramActuals: ParamActual[]
  scoreStats: { label: string; stats: ScoreStats }[]
  /** Where the merchant's work stands as the demo opens, and when it was done: an alert that came in after `at` starts
   * Unworked (the work did not cover it). */
  initialWork: WorkState & { at?: string }
}

const periods = ["Trailing 24 Hours", "Prior 7 Days", "Prior 30 Days", "Prior 60 Days", "Prior 90 Days"]
const stats = (rows: [number, number, number][]) =>
  rows.map(([lowest, average, highest], i) => ({ label: periods[i], stats: { lowest, average, highest } }))

export const MERCHANTS: Merchant[] = [
  {
    mid: "492001837716",
    name: "Harbor Lane Bistro LLC",
    dba: "Harbor Lane Bistro",
    mcc: "5812",
    mccDescription: "Eating Places, Restaurants",
    client: "MVRK",
    processor: "Repay",
    iso: "ISO1041",
    subIso: "SUB1041UNA",
    agent: "AGNT1041UNA",
    boarded: "03/14/2024",
    daysSinceBoarding: 958,
    mcScore: 748,
    scoreDelta: 48,
    mcNewHigh: 10,
    mcJump: 45,
    volumePct: 38,
    netAmount: 12840.5,
    avgNetTicket: 58.37,
    largestTxn: 2400,
    mcHighToday: 748,
    mcScore24hAvg: 742,
    txnCount: 220,
    feedHealth: "4 of 4",
    history90d: 3,
    paramActuals: [
      { code: "P#C2", actual: "+48 points", nextReAlert: "at +63 points" },
      { code: "P#C5", actual: "+45 points", nextReAlert: "at +55 points" },
      { code: "P#C1", actual: "High band (748)", nextReAlert: "at Critical band" },
      { code: "P#C7", actual: "+10 points", nextReAlert: null },
      { code: "P#C11", actual: "+38% volume", nextReAlert: null },
    ],
    // Separate windows, so the score rises and falls between them. 24H keeps today's 748 high and 742 average; the
    // prior 30 days keep their 694 average (the "+54 vs. prior 30-day average" line).
    scoreStats: stats([
      [735, 742, 748],
      [655, 726, 790],
      [571, 694, 768],
      [618, 709, 812],
      [552, 648, 731],
    ]),
    initialWork: { status: "unworked" },
  },
  {
    mid: "492001902245",
    name: "Apex Digital Goods Inc",
    dba: "Apex Digital",
    mcc: "5816",
    mccDescription: "Digital Goods – Games",
    client: "MVRK",
    processor: "Paysafe",
    iso: "ISO1041",
    subIso: "SUB1041UNA",
    agent: "AGNT1041UNA",
    boarded: "07/02/2025",
    daysSinceBoarding: 483,
    mcScore: 815,
    scoreDelta: 43,
    mcNewHigh: 22,
    mcJump: 18,
    volumePct: 64,
    netAmount: 11204.3,
    avgNetTicket: 24.9,
    largestTxn: 640,
    mcHighToday: 815,
    mcScore24hAvg: 801,
    txnCount: 450,
    feedHealth: "4 of 4",
    history90d: 5,
    paramActuals: [
      { code: "P#C2", actual: "+43 points", nextReAlert: null },
      { code: "P#C5", actual: "+18 points", nextReAlert: null },
      { code: "P#C1", actual: "Critical band (815)", nextReAlert: null },
      { code: "P#C7", actual: "+22 points", nextReAlert: null },
      { code: "P#C11", actual: "+64% volume", nextReAlert: null },
    ],
    scoreStats: stats([
      [772, 801, 815],
      [701, 760, 793],
      [655, 728, 793],
      [640, 709, 793],
      [612, 690, 793],
    ]),
    initialWork: { status: "wip", assignee: "Marcus Lee", at: "06:20 PM" },
  },
  {
    mid: "492001655390",
    name: "Northgate Auto Repair",
    dba: "Northgate Auto",
    mcc: "7538",
    mccDescription: "Automotive Service Shops",
    client: "Bluefin",
    processor: "Repay",
    iso: "ISO6308",
    subIso: "SUB6308UNA",
    agent: "AGNT6308UNA",
    boarded: "11/20/2022",
    daysSinceBoarding: 1438,
    mcScore: 821,
    scoreDelta: 36,
    mcNewHigh: 27,
    mcJump: 21,
    volumePct: 12,
    netAmount: 7448.5,
    avgNetTicket: 412.8,
    largestTxn: 3150,
    mcHighToday: 821,
    mcScore24hAvg: 810,
    txnCount: 18,
    feedHealth: "4 of 4",
    history90d: 2,
    paramActuals: [
      { code: "P#C2", actual: "+36 points", nextReAlert: null },
      { code: "P#C5", actual: "+21 points", nextReAlert: null },
      { code: "P#C1", actual: "Critical band (821)", nextReAlert: null },
      { code: "P#C7", actual: "+27 points", nextReAlert: "at +47 points" },
      { code: "P#C11", actual: "+12% volume", nextReAlert: null },
    ],
    scoreStats: stats([
      [794, 810, 821],
      [760, 785, 794],
      [731, 770, 794],
      [702, 755, 794],
      [690, 744, 794],
    ]),
    initialWork: { status: "worked", dispositions: ["Cleared — No Action"], assignee: "Marcus Lee", at: "06:52 AM" },
  },
  {
    mid: "492002114068",
    name: "Lumen Wellness Supply Co",
    dba: "Lumen Wellness",
    mcc: "5499",
    mccDescription: "Misc. Food Stores – Specialty",
    client: "MVRK",
    processor: "Fiserv",
    iso: "ISO1041",
    subIso: "SUB1041WST",
    agent: "AGNT1041WST",
    boarded: "05/09/2026",
    daysSinceBoarding: 172,
    mcScore: 677,
    scoreDelta: 31,
    mcNewHigh: 6,
    mcJump: 14,
    volumePct: 200,
    netAmount: 21377.15,
    avgNetTicket: 96.3,
    largestTxn: 1280,
    mcHighToday: 681,
    mcScore24hAvg: 668,
    txnCount: 222,
    feedHealth: "3 of 4",
    history90d: 2,
    paramActuals: [
      { code: "P#C2", actual: "+31 points", nextReAlert: null },
      { code: "P#C5", actual: "+14 points", nextReAlert: null },
      { code: "P#C1", actual: "High band (677)", nextReAlert: "at Critical band" },
      { code: "P#C7", actual: "+6 points", nextReAlert: null },
      { code: "P#C11", actual: "+200% volume", nextReAlert: "at +300% volume" },
    ],
    scoreStats: stats([
      [646, 668, 681],
      [610, 640, 675],
      [588, 621, 675],
      [560, 604, 675],
      [541, 590, 675],
    ]),
    // Locked to the demo's user, Dana Ruiz: its page offers Unlock Merchant and Disposition.
    initialWork: { status: "wip", assignee: "Dana Ruiz" },
  },
  {
    mid: "492002120931",
    name: "Coastline Ticket Exchange",
    dba: "Coastline Tickets",
    mcc: "7922",
    mccDescription: "Theatrical Producers, Ticket Agencies",
    client: "Bluefin",
    processor: "Paysafe",
    iso: "ISO6308",
    subIso: "SUB6308UNA",
    agent: "AGNT6308NTH",
    boarded: "09/30/2026",
    daysSinceBoarding: 28,
    mcScore: 642,
    scoreDelta: 0,
    mcNewHigh: 0,
    mcJump: 9,
    volumePct: 0,
    netAmount: 8609.8,
    avgNetTicket: 143.5,
    largestTxn: 980,
    mcHighToday: 642,
    mcScore24hAvg: 639,
    txnCount: 60,
    feedHealth: "4 of 4",
    history90d: 1,
    paramActuals: [
      { code: "P#C2", actual: "—", nextReAlert: null },
      { code: "P#C5", actual: "+9 points", nextReAlert: null },
      { code: "P#C1", actual: "High band (642)", nextReAlert: "at Critical band" },
      { code: "P#C7", actual: "—", nextReAlert: null },
      { code: "P#C11", actual: "—", nextReAlert: null },
    ],
    scoreStats: stats([
      [630, 639, 642],
      [630, 636, 642],
      [630, 636, 642],
      [630, 636, 642],
      [630, 636, 642],
    ]),
    // Worked by Dana Ruiz, with two dispositions: its page offers Rework Merchant, to correct it.
    initialWork: { status: "worked", dispositions: ["Contact Merchant", "Hold Funds"], assignee: "Dana Ruiz", at: "06:58 PM" },
  },
  // Alerted by VisionWeb's queues only (demo data): no Mastercard queue alerted on them.
  {
    mid: "492002233417",
    name: "Pinecrest Home Furnishings",
    dba: "Pinecrest Home",
    mcc: "5712",
    mccDescription: "Furniture, Home Furnishings and Equipment Stores",
    client: "MVRK",
    processor: "Repay",
    iso: "ISO1041",
    subIso: "SUB1041UNA",
    agent: "AGNT1041EST",
    boarded: "07/22/2021",
    daysSinceBoarding: 1924,
    mcScore: 512,
    scoreDelta: 6,
    mcNewHigh: 0,
    mcJump: 9,
    volumePct: 142,
    netAmount: 18430.0,
    avgNetTicket: 1228.67,
    largestTxn: 6400,
    mcHighToday: 515,
    mcScore24hAvg: 509,
    txnCount: 15,
    feedHealth: "4 of 4",
    history90d: 1,
    paramActuals: [],
    scoreStats: stats([
      [503, 509, 515],
      [488, 501, 522],
      [470, 497, 530],
      [462, 494, 528],
      [455, 490, 531],
    ]),
    initialWork: { status: "unworked" },
  },
  {
    mid: "492002309854",
    name: "Brightline Travel Agency",
    dba: "Brightline Travel",
    mcc: "4722",
    mccDescription: "Travel Agencies and Tour Operators",
    client: "MVRK",
    processor: "Repay",
    iso: "ISO1041",
    subIso: "SUB1041WST",
    agent: "AGNT1041WST",
    boarded: "11/03/2025",
    daysSinceBoarding: 359,
    mcScore: 588,
    scoreDelta: 14,
    mcNewHigh: 4,
    mcJump: 12,
    volumePct: 64,
    netAmount: 9275.4,
    avgNetTicket: 843.22,
    largestTxn: 3150,
    mcHighToday: 590,
    mcScore24hAvg: 581,
    txnCount: 11,
    feedHealth: "3 of 4",
    history90d: 2,
    paramActuals: [],
    scoreStats: stats([
      [574, 581, 590],
      [552, 570, 596],
      [540, 566, 601],
      [528, 559, 598],
      [519, 551, 588],
    ]),
    initialWork: { status: "unworked" },
  },
  // ---- More merchants for the work-a-merchant rule (demo data) ----
  // Worked at 08:30 AM across its two morning Mastercard queues; a third queue alerted later, at 06:12 PM, so that alert
  // starts Unworked and the merchant needs working again.
  {
    mid: "492002411208",
    name: "Silverline Auto Parts",
    dba: "Silverline Auto",
    mcc: "5533",
    mccDescription: "Automotive Parts and Accessories Stores",
    client: "MVRK",
    processor: "Repay",
    iso: "ISO2275",
    subIso: "SUB2275UNA",
    agent: "AGNT2275UNA",
    boarded: "04/11/2026",
    daysSinceBoarding: 200,
    mcScore: 812,
    scoreDelta: 33,
    mcNewHigh: 24,
    mcJump: 17,
    volumePct: 22,
    netAmount: 16120.4,
    avgNetTicket: 212.11,
    largestTxn: 3890,
    mcHighToday: 812,
    mcScore24hAvg: 801,
    txnCount: 76,
    feedHealth: "4 of 4",
    history90d: 2,
    paramActuals: [
      { code: "P#C7", actual: "+24 points", nextReAlert: "at +34 points" },
      { code: "P#C1", actual: "Critical band (812)", nextReAlert: null },
    ],
    scoreStats: stats([
      [790, 801, 812],
      [744, 772, 788],
      [702, 741, 780],
      [688, 725, 771],
      [661, 703, 760],
    ]),
    initialWork: { status: "worked", dispositions: ["Cleared — No Action"], assignee: "Marcus Lee", at: "08:30 AM" },
  },
  // In progress with another analyst, across both its Mastercard queues.
  {
    mid: "492002418734",
    name: "Copperleaf Café",
    dba: "Copperleaf",
    mcc: "5814",
    mccDescription: "Fast Food Restaurants",
    client: "MVRK",
    processor: "Paysafe",
    iso: "ISO1041",
    subIso: "SUB1041UNA",
    agent: "AGNT1041UNA",
    boarded: "06/30/2026",
    daysSinceBoarding: 120,
    mcScore: 655,
    scoreDelta: 52,
    mcNewHigh: 8,
    mcJump: 12,
    volumePct: 41,
    netAmount: 5310.75,
    avgNetTicket: 18.4,
    largestTxn: 160,
    mcHighToday: 655,
    mcScore24hAvg: 640,
    txnCount: 289,
    feedHealth: "4 of 4",
    history90d: 1,
    paramActuals: [{ code: "P#C2", actual: "+52 points", nextReAlert: "at +67 points" }],
    scoreStats: stats([
      [628, 640, 655],
      [590, 604, 622],
      [571, 588, 610],
      [560, 579, 602],
      [548, 570, 598],
    ]),
    initialWork: { status: "wip", assignee: "Priya Shah", at: "12:20 PM" },
  },
  // Alerted by both systems: Unworked here; in VisionWeb, worked at 07:10 AM, before its second VisionWeb queue alerted.
  {
    mid: "492002420557",
    name: "Northwind Electronics",
    dba: "Northwind",
    mcc: "5732",
    mccDescription: "Electronics Stores",
    client: "MVRK",
    processor: "Repay",
    iso: "ISO2275",
    subIso: "SUB2275UNA",
    agent: "AGNT2275UNA",
    boarded: "09/02/2023",
    daysSinceBoarding: 1152,
    mcScore: 705,
    scoreDelta: 21,
    mcNewHigh: 5,
    mcJump: 38,
    volumePct: 64,
    netAmount: 27450.0,
    avgNetTicket: 402.5,
    largestTxn: 1850,
    mcHighToday: 705,
    mcScore24hAvg: 688,
    txnCount: 68,
    feedHealth: "4 of 4",
    history90d: 2,
    paramActuals: [{ code: "P#C5", actual: "+38 points", nextReAlert: "at +48 points" }],
    scoreStats: stats([
      [672, 688, 705],
      [640, 661, 690],
      [631, 655, 684],
      [620, 649, 676],
      [604, 638, 671],
    ]),
    initialWork: { status: "unworked" },
  },
  // Alerted only by VisionWeb, in two queues at the same time, held in WIP there.
  {
    mid: "492002431190",
    name: "Bluebird Florist",
    dba: "Bluebird Flowers",
    mcc: "5992",
    mccDescription: "Florists",
    client: "MVRK",
    processor: "Paysafe",
    iso: "ISO1041",
    subIso: "SUB1041WST",
    agent: "AGNT1041WST",
    boarded: "02/14/2022",
    daysSinceBoarding: 1717,
    mcScore: 534,
    scoreDelta: 9,
    mcNewHigh: 0,
    mcJump: 6,
    volumePct: 88,
    netAmount: 6210.0,
    avgNetTicket: 64.69,
    largestTxn: 420,
    mcHighToday: 536,
    mcScore24hAvg: 529,
    txnCount: 96,
    feedHealth: "4 of 4",
    history90d: 0,
    paramActuals: [],
    scoreStats: stats([
      [522, 529, 536],
      [505, 518, 533],
      [498, 515, 531],
      [490, 511, 529],
      [484, 506, 527],
    ]),
    initialWork: { status: "unworked" },
  },
]

export interface Alert {
  id: string
  queueId: string
  mid: string
  violated: ParamCode[]
  /** Shown per queue in the merchant's "queues" popover. */
  queueReason: string
  kind: "Alert" | "Re-Alert"
  /** Per-parameter kind when it differs from the alert's own, e.g. a parameter re-alerting in a new alert. */
  paramKinds?: Partial<Record<ParamCode, "Alert" | "Re-Alert">>
  time: string
  /** A VisionWeb queue's alert: the VisionWeb parameters that triggered it. Its `violated` (Mastercard's) is empty. */
  vwViolated?: string[]
  /** A VisionWeb queue's alert: its work as VisionWeb has it (the merchant's VisionWeb work, VW_WORK), shown here and
   * changed only in VisionWeb. */
  vwStatus?: WorkState
}

/**
 * Earlier alerts today on a parameter that alerted again later in the day. A disposition covers the queue's
 * alerts so far that day, so an earlier alert keeps the status it had before the later alert came in.
 */
export const EARLIER_TODAY: {
  mid: string
  queueId: string
  time: string
  code: ParamCode
  kind: "Alert" | "Re-Alert"
  status: WorkStatus
  /** The indicator as it read at that alert, and the re-alert it set, which the later alert crossed (DQ Details). */
  indicator?: { actual: string; nextReAlert: string }
}[] = [
  // P#C5 alerted at +35 (re-alert at +45 with its +10 increment), then re-alerted at 06:12 PM at +45.
  { mid: "492001837716", queueId: "mc-default-monitoring", time: "12:06 PM", code: "P#C5", kind: "Alert", status: "worked", indicator: { actual: "+35 points", nextReAlert: "at +45 points" } },
]

export const ALERTS: Alert[] = [
  // DQ-Mastercard Default Monitoring
  { id: "a1", queueId: "mc-default-monitoring", mid: "492001837716", violated: ["P#C2", "P#C5", "P#C1"], queueReason: "P#C2 · P#C5 · P#C1 · Avg Score +48 vs. 30 days", kind: "Alert", paramKinds: { "P#C5": "Re-Alert" }, time: "06:12 PM" },
  { id: "a2", queueId: "mc-default-monitoring", mid: "492001902245", violated: ["P#C1"], queueReason: "P#C1 · Band moved to Critical (815) from High (772)", kind: "Alert", time: "12:06 PM" },
  { id: "a3", queueId: "mc-default-monitoring", mid: "492001655390", violated: ["P#C7"], queueReason: "P#C7 · New high 821, +27 above prior high", kind: "Alert", time: "06:07 AM" },
  { id: "a4", queueId: "mc-default-monitoring", mid: "492002114068", violated: ["P#C11"], queueReason: "P#C11 · Volume +200% with Avg Score +31", kind: "Re-Alert", time: "12:06 PM" },
  { id: "a5", queueId: "mc-default-monitoring", mid: "492002120931", violated: ["P#C1"], queueReason: "P#C1 · First MC Band on record is High (642)", kind: "Alert", time: "06:12 PM" },
  // DQ-MC Critical Band Watch
  { id: "b1", queueId: "mc-critical-band-watch", mid: "492001902245", violated: ["P#C1"], queueReason: "P#C1 · Band moved up into Critical (815)", kind: "Alert", time: "12:06 PM" },
  { id: "b2", queueId: "mc-critical-band-watch", mid: "492001655390", violated: ["P#C7"], queueReason: "P#C7 · Critical band, new high 821", kind: "Alert", time: "06:07 AM" },
  // DQ-New and Ramping Merchants
  { id: "c1", queueId: "new-and-ramping", mid: "492001837716", violated: ["P#C1"], queueReason: "P#C1 · Band moved up into High or Critical", kind: "Alert", time: "06:12 PM" },
  { id: "c2", queueId: "new-and-ramping", mid: "492001902245", violated: ["P#C1"], queueReason: "P#C1 · Band moved up into High or Critical", kind: "Alert", time: "12:06 PM" },
  { id: "c3", queueId: "new-and-ramping", mid: "492002114068", violated: ["P#C11"], queueReason: "P#C11 · Volume +200% with MC Score +31", kind: "Alert", time: "12:06 PM" },
  // Silverline: two queues at 06:07 AM (worked at 08:30 AM), then a third at 06:12 PM (after the work: Unworked).
  { id: "d1", queueId: "mc-default-monitoring", mid: "492002411208", violated: ["P#C7"], queueReason: "P#C7 · New high 812, +24 above prior high", kind: "Alert", time: "06:07 AM" },
  { id: "d2", queueId: "mc-critical-band-watch", mid: "492002411208", violated: ["P#C7"], queueReason: "P#C7 · Critical band, new high 812", kind: "Alert", time: "06:07 AM" },
  { id: "d3", queueId: "new-and-ramping", mid: "492002411208", violated: ["P#C1"], queueReason: "P#C1 · Band moved up into Critical (812)", kind: "Alert", time: "06:12 PM" },
  // Copperleaf: two queues at 12:06 PM, in WIP with Priya Shah since 12:20 PM.
  { id: "d4", queueId: "mc-default-monitoring", mid: "492002418734", violated: ["P#C2"], queueReason: "P#C2 · Avg Score +52 vs. 30 days", kind: "Alert", time: "12:06 PM" },
  { id: "d5", queueId: "new-and-ramping", mid: "492002418734", violated: ["P#C2"], queueReason: "P#C2 · Avg Score +52 vs. 30 days", kind: "Alert", time: "12:06 PM" },
  // Northwind: one Mastercard queue, Unworked.
  { id: "d6", queueId: "mc-default-monitoring", mid: "492002420557", violated: ["P#C5"], queueReason: "P#C5 · Single jump +38 on a $1,850 sale", kind: "Alert", time: "06:12 PM" },
  { id: "c4", queueId: "new-and-ramping", mid: "492002120931", violated: ["P#C1"], queueReason: "P#C1 · First MC Band on record is High (642)", kind: "Alert", time: "06:12 PM" },
]

export const getMerchant = (mid: string) => MERCHANTS.find((m) => m.mid === mid)
export const getQueue = (id: string) => QUEUES.find((q) => q.id === id)
export const getAlert = (id: string) => ALERTS.find((a) => a.id === id)
/**
 * VisionWeb queues' alerts on the Report Date (demo data), each on the VisionWeb parameters that alerted on the merchant
 * (`VW_ALERTS`), with the status VisionWeb has for it. Kept apart from `ALERTS`, the Mastercard alerts users work here.
 */
const VW_QUEUE_ALERTS_RAW: Alert[] = [
  { id: "v1", queueId: "vw-volume-spike", mid: "492001837716", violated: [], vwViolated: ["P4"], queueReason: "P4 · Net amount 68% above the 90-day average", kind: "Alert", time: "06:00 AM" },
  { id: "v2", queueId: "vw-volume-spike", mid: "492002114068", violated: [], vwViolated: ["P6"], queueReason: "P6 · Average ticket 248% above the 89-day average", kind: "Alert", time: "06:00 AM" },
  { id: "v3", queueId: "vw-keyed-foreign", mid: "492001837716", violated: [], vwViolated: ["P8"], queueReason: "P8 · 74% of today's amount keyed", kind: "Alert", time: "06:00 AM" },
  { id: "v5", queueId: "vw-volume-spike", mid: "492002233417", violated: [], vwViolated: ["P4"], queueReason: "P4 · Net amount 142% above the 90-day average", kind: "Alert", time: "12:00 PM" },
  { id: "v6", queueId: "vw-keyed-foreign", mid: "492002309854", violated: [], vwViolated: ["P2", "P8"], queueReason: "P2 · P8 · Foreign and keyed transactions today", kind: "Alert", time: "12:00 PM" },
  // Northwind: VisionWeb worked it at 07:10 AM, after its 06:00 AM alert and before its 12:00 PM one.
  { id: "v7", queueId: "vw-volume-spike", mid: "492002420557", violated: [], vwViolated: ["P6"], queueReason: "P6 · Average ticket 260% above the 89-day average", kind: "Alert", time: "06:00 AM" },
  { id: "v8", queueId: "vw-keyed-foreign", mid: "492002420557", violated: [], vwViolated: ["P8"], queueReason: "P8 · 61% of today's amount keyed", kind: "Alert", time: "12:00 PM" },
  // Bluebird: two VisionWeb queues at 06:00 AM, both in VisionWeb's WIP.
  { id: "v9", queueId: "vw-volume-spike", mid: "492002431190", violated: [], vwViolated: ["P4"], queueReason: "P4 · Net amount 88% above the 90-day average", kind: "Alert", time: "06:00 AM" },
  { id: "v10", queueId: "vw-keyed-foreign", mid: "492002431190", violated: [], vwViolated: ["P2"], queueReason: "P2 · 15 foreign card transactions today", kind: "Alert", time: "06:00 AM" },
  { id: "v4", queueId: "vw-keyed-foreign", mid: "492001902245", violated: [], vwViolated: ["P2"], queueReason: "P2 · 9 foreign card transactions today", kind: "Re-Alert", time: "06:00 AM" },
]

/**
 * VisionWeb's work on each merchant (demo data), with when it was done. As in Titan, a merchant is worked, not one
 * queue's alert: the work covers every VisionWeb alert on the merchant that came in before it, in every queue, and an
 * alert that comes in later starts Unworked. Titan only shows this; it changes in VisionWeb.
 */
const VW_WORK: Record<string, WorkState & { at: string }> = {
  // Harbor Lane: both its 06:00 AM alerts, worked together.
  "492001837716": { status: "worked", dispositions: ["Cleared — No Action"], assignee: "Jordan Park", at: "06:40 AM" },
  "492002233417": { status: "wip", assignee: "Jordan Park", at: "12:20 PM" },
  // Northwind: two dispositions, as VisionWeb also gives a merchant one or more.
  "492002420557": { status: "worked", dispositions: ["Contact Merchant", "Hold Funds"], assignee: "Jordan Park", at: "07:10 AM" },
  "492002431190": { status: "wip", assignee: "Jordan Park", at: "06:30 AM" },
}

/** A VisionWeb alert's work: the merchant's VisionWeb work when the alert came in before it, otherwise Unworked. */
const vwWorkFor = (a: Alert): WorkState => {
  const work = VW_WORK[a.mid]
  if (!work || minutesOf(a.time) > minutesOf(work.at)) return { status: "unworked" }
  return { status: work.status, dispositions: work.dispositions, assignee: work.assignee, at: work.at }
}

export const VW_QUEUE_ALERTS: Alert[] = VW_QUEUE_ALERTS_RAW.map((a) => ({ ...a, vwStatus: vwWorkFor(a) }))

/** Every queue's alerts, Mastercard's and VisionWeb's. */
export const ALL_ALERTS: Alert[] = [...ALERTS, ...VW_QUEUE_ALERTS]

export const alertsForQueue = (queueId: string) => ALL_ALERTS.filter((a) => a.queueId === queueId)

/** Every queue's alerts on the merchant, Mastercard's and VisionWeb's. */
export const allAlertsForMerchant = (mid: string) => ALL_ALERTS.filter((a) => a.mid === mid)
/** The merchant's Mastercard alerts: the ones worked here. */
export const alertsForMerchant = (mid: string) => ALERTS.filter((a) => a.mid === mid)

export const paramKind = (a: Alert, code: ParamCode) => a.paramKinds?.[code] ?? a.kind
/** An alert reads Re-Alert only when every parameter in it re-alerted. A VisionWeb alert has no Mastercard parameters,
 * so it reads its own kind. */
export const alertKind = (a: Alert): "Alert" | "Re-Alert" =>
  a.vwViolated ? a.kind : a.violated.every((p) => paramKind(a, p) === "Re-Alert") ? "Re-Alert" : "Alert"

// ---------- MC band ----------
// Score Bands v1.0: Very Low 0–199 · Low 200–399 · Medium 400–599 · High 600–799 · Critical 800–999
export type McBand = "Very Low" | "Low" | "Medium" | "High" | "Critical"
export function mcBand(score: number): McBand {
  if (score >= 800) return "Critical"
  if (score >= 600) return "High"
  if (score >= 400) return "Medium"
  if (score >= 200) return "Low"
  return "Very Low"
}
export const BAND_LEVEL: Record<McBand, number> = { "Very Low": 1, Low: 2, Medium: 3, High: 4, Critical: 5 }

// ---------- DQ details ----------
export interface Cycle {
  time: string
  cycle: string
  alert: boolean
  violated: ParamCode[]
  /** Parameters that re-alerted in this cycle in every queue that alerted on them. */
  reAlerted: ParamCode[]
  score: number
}

export function cyclesFor(alert: Alert, merchant: Merchant): Cycle[] {
  const isEvening = alert.time.endsWith("PM") && alert.time.startsWith("06")
  const reAlerted = alert.violated.filter((p) => paramKind(alert, p) === "Re-Alert")
  if (isEvening) {
    return [
      { time: "06:12 PM", cycle: "Cycle 4 of 4", alert: true, violated: alert.violated, reAlerted, score: merchant.mcScore },
      { time: "12:06 PM", cycle: "Cycle 3 of 4", alert: false, violated: [], reAlerted: [], score: merchant.mcScore - 3 },
    ]
  }
  return [
    { time: "06:12 PM", cycle: "Cycle 4 of 4", alert: false, violated: [], reAlerted: [], score: merchant.mcScore },
    { time: alert.time, cycle: alert.time.endsWith("AM") ? "Cycle 2 of 4" : "Cycle 3 of 4", alert: true, violated: alert.violated, reAlerted, score: merchant.mcScore - 4 },
  ]
}

export interface AlertHistoryRow {
  dateTime: string
  kind: "Alert" | "Re-Alert"
  /** Mastercard's P#C parameters, or VisionWeb's P-codes on a VisionWeb queue's alert. */
  params: string[]
  status: WorkStatus
  daysAgo: number
}

export function alertHistoryFor(alert: Alert, merchant: Merchant, currentStatus: WorkStatus): AlertHistoryRow[] {
  const rows: AlertHistoryRow[] = [
    { dateTime: `${REPORT_DATE} ${alert.time}`, kind: alert.kind, params: alert.violated, status: currentStatus, daysAgo: 0 },
  ]
  const past: AlertHistoryRow[] = [
    // Alerts land on MC file cycles; a re-alert follows an earlier alert on the same parameter that day.
    { dateTime: "09/14/2026 06:10 PM", kind: "Alert", params: [alert.violated[0]], status: "worked", daysAgo: 44 },
    { dateTime: "08/02/2026 06:14 PM", kind: "Re-Alert", params: [alert.violated[Math.min(1, alert.violated.length - 1)]], status: "worked", daysAgo: 87 },
    { dateTime: "08/02/2026 12:05 PM", kind: "Alert", params: [alert.violated[Math.min(1, alert.violated.length - 1)]], status: "worked", daysAgo: 87 },
    { dateTime: "06/18/2026 06:08 AM", kind: "Alert", params: [alert.violated[0]], status: "worked", daysAgo: 132 },
    { dateTime: "03/03/2026 12:07 PM", kind: "Alert", params: [alert.violated[0]], status: "worked", daysAgo: 239 },
  ]
  return rows.concat(past.slice(0, Math.max(0, merchant.history90d - 1) + 3))
}

// ---------- VisionWeb alerts (demo data) ----------

/** VisionWeb's parameters, P1 to P999 (no "#", unlike Mastercard's P#C parameters), from VisionWeb's parameter list. */
export const VW_PARAMETERS = VW_PARAMETER_LIST

/** The VisionWeb parameters that alerted on each merchant on the Report Date, with the merchant's actual value
 *  (demo data); a merchant left out has none. */
const VW_ALERTS: Record<string, { code: string; actual: string }[]> = {
  "492001837716": [{ code: "P4", actual: "68% · $5,120" }, { code: "P8", actual: "74% · $410" }],
  "492001902245": [{ code: "P2", actual: "12 · $1,240" }],
  "492002114068": [{ code: "P6", actual: "248% · $182" }, { code: "P199", actual: "1.42% · $6,310" }],
  "492002233417": [{ code: "P4", actual: "142% · $18,430" }, { code: "P46", actual: "$24,800" }],
  "492002309854": [{ code: "P2", actual: "14 · $2,870" }, { code: "P8", actual: "81% · $7,510" }],
  "492002420557": [{ code: "P6", actual: "260% · $140" }, { code: "P8", actual: "61% · $95" }],
  "492002431190": [{ code: "P4", actual: "88% · $6,200" }, { code: "P2", actual: "15 · $410" }],
}

/** The merchant's actual value on a VisionWeb parameter that alerted, such as "68% · $3,120". */
export const vwActualFor = (mid: string, code: string) => VW_ALERTS[mid]?.find((a) => a.code === code)?.actual

/** The codes of the VisionWeb parameters that alerted on the merchant. */
export const vwAlertsFor = (mid: string): string[] => (VW_ALERTS[mid] ?? []).map((a) => a.code)

// ---------- Times ----------

/** Minutes since midnight, for ordering "06:12 PM"-style times. */
export function minutesOf(time: string) {
  const [hms, ampm] = time.split(" ")
  const [h, m] = hms.split(":").map(Number)
  return ((h % 12) + (ampm === "PM" ? 12 : 0)) * 60 + m
}

/** The merchant's latest alert today, as "MM/DD/YYYY hh:mm AM". */
/** The day's last MC File Cycle, when the MC Score was last refreshed. */
const LAST_MC_CYCLE = "06:12 PM"

/** When the merchant's MC Score was read: its latest Mastercard alert, or for a merchant no Mastercard queue alerted
 * on, the day's last MC File Cycle. */
export function lastAlertedFor(mid: string): string {
  const latest = [...alertsForMerchant(mid)].sort((a, b) => minutesOf(b.time) - minutesOf(a.time))[0]
  return `${REPORT_DATE} ${latest?.time ?? LAST_MC_CYCLE}`
}

export type MerchantCycleRow = Cycle & { queueId: string }

/** Today's cycles that alerted, one row per cycle and detection queue, with the parameters that queue alerted on. */
export function merchantCyclesFor(merchant: Merchant): MerchantCycleRow[] {
  const rows = new Map<string, { time: string; cycle: string; queueId: string; score: number; plain: Set<ParamCode>; re: Set<ParamCode> }>()
  const add = (cycle: string, time: string, queueId: string, score: number, code: ParamCode, kind: "Alert" | "Re-Alert") => {
    const key = `${cycle}|${queueId}`
    const r = rows.get(key) ?? { time, cycle, queueId, score, plain: new Set<ParamCode>(), re: new Set<ParamCode>() }
    ;(kind === "Re-Alert" ? r.re : r.plain).add(code)
    rows.set(key, r)
  }
  for (const a of alertsForMerchant(merchant.mid)) {
    for (const c of cyclesFor(a, merchant).filter((c) => c.alert)) {
      for (const p of c.violated) add(c.cycle, c.time, a.queueId, c.score, p, paramKind(a, p))
    }
  }
  for (const e of EARLIER_TODAY.filter((e) => e.mid === merchant.mid)) {
    add(e.time.endsWith("AM") ? "Cycle 2 of 4" : "Cycle 3 of 4", e.time, e.queueId, merchant.mcScore - 4, e.code, e.kind)
  }
  const order = (id: string) => QUEUES.findIndex((q) => q.id === id)
  return [...rows.values()]
    .map((r) => ({
      time: r.time,
      cycle: r.cycle,
      queueId: r.queueId,
      alert: true,
      score: r.score,
      violated: PARAM_ORDER.filter((p) => r.plain.has(p) || r.re.has(p)),
      reAlerted: PARAM_ORDER.filter((p) => r.re.has(p) && !r.plain.has(p)),
    }))
    .sort((a, b) => minutesOf(b.time) - minutesOf(a.time) || order(a.queueId) - order(b.queueId))
}

/** A row of the merchant's whole history: its queue, and who holds its work while it is WIP, so its badge shows whose
 *  lock it is, as Work Status shows everywhere. */
export type MerchantAlertHistoryRow = AlertHistoryRow & { queueId: string; assignee?: string }

/**
 * One row per parameter each time it alerted, newest first, each with that alert's own status: the latest alerts
 * show their queue's current status, earlier alerts today keep the status they had, earlier days show how they ended.
 */
export function merchantAlertHistoryFor(merchant: Merchant, workFor: (queueId: string) => WorkState): MerchantAlertHistoryRow[] {
  return [...mcAlertHistoryFor(merchant, workFor), ...vwAlertHistoryFor(merchant)].sort(
    (a, b) => a.daysAgo - b.daysAgo || minutesOf(b.dateTime.slice(11)) - minutesOf(a.dateTime.slice(11))
  )
}

/** Earlier VisionWeb alerts on the merchant (demo data): the same parameters, alerted and worked on earlier days. */
const VW_PAST = [
  { daysAgo: 21, date: "10/07/2026", time: "06:00 AM", kind: "Alert" as const },
  { daysAgo: 64, date: "08/25/2026", time: "12:00 PM", kind: "Re-Alert" as const },
  { daysAgo: 150, date: "05/31/2026", time: "06:00 AM", kind: "Alert" as const },
]

/** The merchant's VisionWeb alerts: today's, with the status VisionWeb has, and earlier ones that VisionWeb worked. */
function vwAlertHistoryFor(merchant: Merchant): MerchantAlertHistoryRow[] {
  const alerts = VW_QUEUE_ALERTS.filter((a) => a.mid === merchant.mid)
  const today = alerts.flatMap((a) =>
    (a.vwViolated ?? []).map((code) => ({
      dateTime: `${REPORT_DATE} ${a.time}`,
      queueId: a.queueId,
      kind: a.kind,
      params: [code],
      status: a.vwStatus?.status ?? "unworked",
      assignee: a.vwStatus?.assignee,
      daysAgo: 0,
    }))
  )
  const past = alerts.flatMap((a, i) =>
    VW_PAST.slice(i % 2).map((p) => ({
      dateTime: `${p.date} ${p.time}`,
      queueId: a.queueId,
      kind: p.kind,
      params: [(a.vwViolated ?? [])[0]],
      status: "worked" as const,
      daysAgo: p.daysAgo,
    }))
  )
  return [...today, ...past]
}

/** The merchant's Mastercard alerts, as worked here. */
function mcAlertHistoryFor(merchant: Merchant, workFor: (queueId: string) => WorkState): MerchantAlertHistoryRow[] {
  const alerts = alertsForMerchant(merchant.mid)
  if (!alerts.length) return []
  // An alert's own status; the latest alerts carry their queue's current work, with who holds it.
  const row = (time: string, queueId: string, code: ParamCode, kind: "Alert" | "Re-Alert", work: WorkState = workFor(queueId)): MerchantAlertHistoryRow => ({
    dateTime: `${REPORT_DATE} ${time}`,
    queueId,
    kind,
    params: [code],
    status: work.status,
    assignee: work.assignee,
    daysAgo: 0,
  })
  const today = [
    ...alerts.flatMap((a) => a.violated.map((code) => row(a.time, a.queueId, code, paramKind(a, code)))),
    ...EARLIER_TODAY.filter((e) => e.mid === merchant.mid).map((e) => row(e.time, e.queueId, e.code, e.kind, { status: e.status })),
  ].sort((a, b) => minutesOf(b.dateTime.slice(11)) - minutesOf(a.dateTime.slice(11)))
  const past = alertHistoryFor(alerts[0], merchant, workFor(alerts[0].queueId).status)
    .slice(1)
    .map((r) => ({ ...r, queueId: alerts[0].queueId }))
  return [...today, ...past]
}

// ---------- Transactions ----------
// MC Reason Codes, as Mastercard sent them on 11/09/2026 (wiki: Titan / MC Reason Codes). Each code combines a merchant
// group, by days open, with a pattern: A0xx, A1xx and A2xx are Fraud Codes, A801–A815 Genuine Codes.
export type MerchantGroup = "New Merchant" | "Yearly Onboarded Merchant" | "Established Merchant"
export const MERCHANT_GROUPS: MerchantGroup[] = ["New Merchant", "Yearly Onboarded Merchant", "Established Merchant"]

/** A merchant's group by days open: New fewer than 90, Yearly Onboarded up to 365, Established after. */
export const merchantGroup = (daysOpen: number): MerchantGroup =>
  daysOpen < 90 ? "New Merchant" : daysOpen <= 365 ? "Yearly Onboarded Merchant" : "Established Merchant"

/** The patterns, in Mastercard's order, with names shortened from its descriptions. Fraud pattern n is A0nn, A1nn, A2nn. */
export const FRAUD_PATTERNS = [
  "High chargeback count",
  "Spike in chargeback total",
  "In a high-risk MCC",
  "High chargeback volume with cross-border",
  "Spike in transaction count with cross-border",
  "High chargeback volume",
  "High ratio of card-not-present (CNP) declines",
  "Spike in CNP purchase amount",
  "Spike in international transaction count",
  "Spike in declined transaction count",
  "Spike in card-not-present transaction count",
  "High ticket value of international transactions",
  "High ratio of same-card transactions",
  "Spike in transactions",
  "Mail order or telephone order (MOTO) deviation",
  "Refund deviation",
  "Dormant merchant with spike in transactions",
  "High ratio of authorization test transactions",
  "High-value recurring transactions from cross-border",
  "High volume ratio from same-card transactions",
  "Complex risky transaction patterns",
] as const
/** Genuine pattern n is A80n for a New Merchant, A80(n+5) Yearly Onboarded and A81n Established. */
export const GENUINE_PATTERNS = [
  "Transaction frequency is normal",
  "Transaction volume is normal",
  "Currency is normal for the type and location of the business",
  "Low chargeback ratio",
  "Normal transaction patterns",
] as const

export interface McReasonCode {
  code: string
  type: "Fraud Code" | "Genuine Code"
  group: MerchantGroup
  pattern: string
  /** Mastercard's own words, as it wrote them; shown with a capital first letter. */
  description: string
}

/** Every code's description as Mastercard wrote it. */
const MC_DESCRIPTIONS: Record<string, string> = {
  A001: "New merchant with high chargeback count",
  A002: "New merchant with spike in chargeback total",
  A003: "New merchant is in a high-risk MCC",
  A004: "New merchant with high chargeback volume with cross-border",
  A005: "New merchant with spike in transactions count with cross-border",
  A006: "New merchant with high chargeback volume",
  A007: "New merchant with high ratio of CNP declines",
  A008: "New merchant with spike of CNP purchase amount",
  A009: "New merchant with spike of international transaction count",
  A010: "New merchant with spike of declined transaction count",
  A011: "New merchant with spike in card-not-present transaction count",
  A012: "New merchant with high ticket value of international transactions",
  A013: "New merchant with high ratio of same-card transactions",
  A014: "New merchant with spike in transactions",
  A015: "New merchants with moto deviation",
  A016: "New merchants with refund deviation",
  A017: "Dormant merchant spike in transaction",
  A018: "Merchant with high ratio of auth test transaction",
  A019: "Merchant has high-value recurring transactions from cross-border",
  A020: "Merchant with high volume ratio from same-card transactions",
  A021: "New merchant with complex risky transaction patterns",
  A101: "yearly onboarded merchants with high chargeback count",
  A102: "yearly onboarded merchants with spike in chargeback total",
  A103: "yearly onboarded merchants is in a high-risk MCC",
  A104: "yearly onboarded merchants with high chargeback volume with cross-border",
  A105: "yearly onboarded merchants with spike in transactions count with cross-border",
  A106: "yearly onboarded merchants with high chargeback volume",
  A107: "yearly onboarded merchants with high ratio of CNP declines",
  A108: "yearly onboarded merchants with spike of CNP purchase amount",
  A109: "yearly onboarded merchants with spike of international transaction count",
  A110: "yearly onboarded merchants with spike of declines transaction count",
  A111: "yearly onboarded merchants with spike in card-not-present transaction count",
  A112: "yearly onboarded merchants with high ticket value international transactions",
  A113: "yearly onboarded merchants with ratio of same-card transactions",
  A114: "yearly onboarded merchants with spike in transactions",
  A115: "yearly onboarded merchants moto deviation",
  A116: "yearly onboarded merchants refund deviation",
  A117: "yearly onboarded dormant merchant spike in transaction",
  A118: "yearly onboarded merchants with high ratio of auth test transaction",
  A119: "yearly onboarded merchants has high-value recurring transactions from cross-border",
  A120: "yearly onboarded merchants with high volume ratio from same-card transactions",
  A121: "yearly onboarded merchants with complex risky transaction patterns",
  A201: "Established merchants with high chargeback count",
  A202: "Established merchants with spike in chargeback total",
  A203: "Established merchants is in a high-risk MCC",
  A204: "Established merchants with high chargeback volume with cross-border",
  A205: "Established merchants with spike in transactions count with cross-border",
  A206: "Established merchants with high chargeback volume",
  A207: "Established merchants with high ratio of CNP declines",
  A208: "Established merchants with spike of CNP purchase amount",
  A209: "Established merchants with spike of international transaction count",
  A210: "Established merchants with spike of declines transaction count",
  A211: "Established merchants with spike in card-not-present transaction count",
  A212: "Established merchants with high ticket value international transactions",
  A213: "Established merchants with high ratio of same-card transactions",
  A214: "Established merchants with spike in transactions",
  A215: "Established merchants with moto deviation",
  A216: "Established merchants with refund deviation",
  A217: "Established dormant merchant spike in transactions",
  A218: "Established merchants with high ratio of auth test transaction",
  A219: "Established merchants has high-value recurring transactions from cross-border",
  A220: "Established merchants with high volume ratio from same-card transactions",
  A221: "Established merchants with complex risky transaction patterns",
  A801: "New merchant's transaction frequency is normal",
  A802: "New merchant's transaction volume is normal",
  A803: "New merchant currency is normal for the type and location of the business",
  A804: "New merchant with low chargeback ratio",
  A805: "New merchant with normal transaction patterns",
  A806: "yearly onboarded merchants's transaction fequency is normal",
  A807: "yearly onboarded merchants's transaction volume is normal",
  A808: "yearly onboarded merchants currency is normal for the type and location of the business",
  A809: "yearly onboarded merchants with low chargeback ratio",
  A810: "yearly onboarded merchants with normal transaction patterns",
  A811: "Established merchants's transaction fequency is normal",
  A812: "Established merchants's transaction volume is normal",
  A813: "Established merchants currency is normal for the type and location of the business",
  A814: "Established merchants with low chargeback ratio",
  A815: "Established merchants with normal transaction patterns",
}

const pad = (n: number) => String(n).padStart(3, "0")

/** Every MC Reason Code, keyed by code: 63 Fraud Codes and 15 Genuine Codes. */
export const MC_REASON_CODES: Record<string, McReasonCode> = Object.fromEntries(
  MERCHANT_GROUPS.flatMap((group, g) => [
    ...FRAUD_PATTERNS.map((pattern, i) => `A${pad(g * 100 + i + 1)}` as const).map((code, i) => ({ code, type: "Fraud Code" as const, group, pattern: FRAUD_PATTERNS[i]})),
    ...GENUINE_PATTERNS.map((pattern, i) => ({ code: `A${800 + g * 5 + i + 1}`, type: "Genuine Code" as const, group, pattern })),
  ]).map((c) => [c.code, { ...c, description: MC_DESCRIPTIONS[c.code] }]),
)

export interface Transaction {
  reportDate: string
  dateTime: string
  card: "Visa" | "Mastercard" | "Discover" | "Amex"
  country: string
  account: string
  bin: string
  type: "Sale" | "Refund"
  amount: number
  responseCode: string
  fileSource: string
  /** Mastercard's post-transaction score and reason code: on Mastercard transactions only, null on Visa, Discover and Amex. */
  score: number | null
  reasonCode: string | null
  // VisionWeb's Transaction History fields.
  /** How many times the account was used at the merchant that day. */
  accountUses: number
  /** The card's expiration, MM/YY. */
  expiration: string
  match: "Yes" | "No"
  /** Approved, Declined or Forced. */
  adf: "A" | "D" | "F"
  authCode: string | null
  avs: string
  cvv: string
  keyed: "Yes" | "No"
  emv: "Yes" | "No"
  settled: "Yes" | "No"
}

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const CARDS: { card: Transaction["card"]; prefix: string; weight: number }[] = [
  { card: "Visa", prefix: "4", weight: 0.5 },
  { card: "Mastercard", prefix: "5", weight: 0.3 },
  { card: "Discover", prefix: "6011", weight: 0.1 },
  { card: "Amex", prefix: "37", weight: 0.1 },
]

function pick<T>(rand: () => number, items: { weight: number; value: T }[]): T {
  let r = rand()
  for (const it of items) {
    if ((r -= it.weight) < 0) return it.value
  }
  return items[items.length - 1].value
}

function digits(rand: () => number, n: number) {
  return Array.from({ length: n }, () => Math.floor(rand() * 10)).join("")
}

const latestCodes = new Map<string, string>()
/** The reason code that came with the merchant's latest MC score: its latest Mastercard transaction's ("" with none). */
export function latestReasonCode(merchant: Merchant): string {
  if (!latestCodes.has(merchant.mid)) latestCodes.set(merchant.mid, transactionsFor(merchant).find((t) => t.reasonCode)?.reasonCode ?? "")
  return latestCodes.get(merchant.mid)!
}

export function transactionsFor(merchant: Merchant): Transaction[] {
  const rand = seeded(Number(merchant.mid.slice(-6)))
  const rows: Transaction[] = []
  let score = merchant.mcScore
  // Each merchant has a few reason codes that dominate, as in real data: six Fraud Codes of its merchant group, weighted.
  const codeRand = seeded(Number(merchant.mid.slice(-6)) * 7 + 3)
  const mine = merchantGroup(merchant.daysSinceBoarding)
  const group = Object.values(MC_REASON_CODES).filter((c) => c.group === mine && c.type === "Fraud Code").map((c) => c.code)
  // A seeded Fisher-Yates shuffle, so the server and the browser pick the same codes.
  const shuffled = [...group]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(codeRand() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  shuffled.length = 6
  const codeWeights = [0.38, 0.24, 0.15, 0.11, 0.07, 0.05]
  const codes = shuffled.map((value, i) => ({ weight: codeWeights[i], value }))
  // VisionWeb's fields come from their own sequence, so the other values stay as they were.
  const vwRand = seeded(Number(merchant.mid.slice(-6)) * 13 + 5)
  // The account numbers' hidden digits come from their own sequence too, so nothing else changes.
  const accountRand = seeded(Number(merchant.mid.slice(-6)) * 17 + 11)
  // Start at 05:48 PM on the report date and walk backwards ~7 minutes per transaction; then the six days before, each
  // with a share of the report date's count, so Transaction History has a week to show.
  const days = [0, 1, 2, 3, 4, 5, 6]
  const slots = days.flatMap((d) => {
    const count = d === 0 ? merchant.txnCount : Math.round(merchant.txnCount * (0.55 + ((d * 37) % 40) / 100))
    const start = new Date(2026, 9, 28 - d, 17, 48, 0)
    return Array.from({ length: count }, (_, i) => ({ d, t: new Date(start.getTime() - i * 7 * 60 * 1000 + (i % 3) * 60 * 1000) }))
  })
  for (const { d, t } of slots) {
    const isRefund = rand() < 0.08
    const amount = Math.round((10 + rand() * merchant.avgNetTicket * 2) * 100) / 100
    const change = isRefund ? 0 : rand() < 0.3 ? 1 : 0
    const { card, prefix } = pick(rand, CARDS.map((c) => ({ weight: c.weight, value: c })))
    const bin = prefix + digits(rand, (rand() < 0.25 ? 8 : 6) - prefix.length)
    const country = pick(rand, [
      { weight: 0.85, value: "USA" },
      { weight: 0.07, value: "Canada" },
      { weight: 0.05, value: "Mexico" },
      { weight: 0.03, value: "United Kingdom" },
    ])
    const responseCode = isRefund ? "00" : pick(rand, [
      { weight: 0.9, value: "00" },
      { weight: 0.06, value: "05" },
      { weight: 0.04, value: "51" },
    ])
    const isMastercard = card === "Mastercard"
    const reasonCode = pick(codeRand, codes)
    const declined = responseCode !== "00"
    const keyed = vwRand() < 0.18
    rows.push({
      reportDate: formatDateTime(t).slice(0, 10),
      dateTime: formatDateTime(t),
      card,
      country,
      // The full number (15 digits on Amex, 16 on the rest); who sees it unmasked follows VisionWeb (maskAccount).
      account: (() => {
        const last4 = digits(rand, 4)
        return bin + digits(accountRand, (card === "Amex" ? 15 : 16) - bin.length - 4) + last4
      })(),
      bin,
      type: isRefund ? "Refund" : "Sale",
      amount: isRefund ? -amount : amount,
      responseCode,
      // Each day's file: "REPAY_TXN_20261027_01.dat" the day before.
      fileSource: `${merchant.processor.toUpperCase()}_TXN_${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, "0")}${String(t.getDate()).padStart(2, "0")}_01.dat`,
      score: isMastercard ? score : null,
      reasonCode: isMastercard ? reasonCode : null,
      accountUses: 1 + Math.floor(vwRand() * vwRand() * 4),
      expiration: `${String(1 + Math.floor(vwRand() * 12)).padStart(2, "0")}/${27 + Math.floor(vwRand() * 4)}`,
      match: vwRand() < 0.9 ? "Yes" : "No",
      adf: declined ? "D" : vwRand() < 0.03 ? "F" : "A",
      authCode: declined ? null : Math.floor(vwRand() * 1e6).toString(36).toUpperCase().padStart(6, "0").slice(-6),
      avs: pick(vwRand, [{ weight: 0.7, value: "Y" }, { weight: 0.12, value: "Z" }, { weight: 0.1, value: "A" }, { weight: 0.08, value: "N" }]),
      cvv: keyed ? pick(vwRand, [{ weight: 0.85, value: "M" }, { weight: 0.15, value: "N" }]) : "P",
      keyed: keyed ? "Yes" : "No",
      emv: keyed ? "No" : vwRand() < 0.8 ? "Yes" : "No",
      settled: d === 0 ? "No" : "Yes",
    })
    score = Math.max(0, score - change)
  }
  return rows
}

// ---------- Notes ----------
export interface Note {
  id: string
  author: string
  dateTime: string
  body: string
  source: "Titan" | "VisionWeb"
  /** The status change the note was written with, from Mark Work, e.g. "Changed to Worked · Hold Funds". */
  change?: string
  /** The queue of that status change. */
  queueId?: string
}

export const INITIAL_NOTES: Record<string, Note[]> = {
  "492001837716": [
    { id: "n1", author: "Dana Ruiz", dateTime: "10/28/2026 06:40 PM", body: "Called owner about the $2,400 sale at 02:14 AM. Says it is a catering deposit for an event on 11/02/2026; invoice requested.", source: "Titan" },
    { id: "n2", author: "Marcus Lee", dateTime: "10/21/2026 10:15 AM", body: "Annual review complete. Volume in line with application; no change to reserve.", source: "VisionWeb" },
  ],
  "492001902245": [
    { id: "n3", author: "Marcus Lee", dateTime: "10/28/2026 12:31 PM", body: "Locked for review. Pulling chargeback ratio for the last 60 days.", source: "Titan" },
  ],
}

/**
 * One line of a merchant's Activity Log, newest first, read as "[Someone or System] did something.": a queue alerting it
 * (System), or someone changing its work (Work Merchant or Rework Merchant to WIP, Unlock Merchant to Unworked, Set
 * Disposition to Worked) or adding, editing or deleting a note, here or in VisionWeb. Set Disposition with a note makes
 * two lines.
 */
export interface Activity {
  id: string
  dateTime: string
  /** Who did it; none for a queue's alert, which shows as System. */
  actor?: string
  /** What they did, as the rest of the sentence: "added note." or, for a Work Status change, "changed Work Status". */
  action: string
  /** A Work Status change: the old status and the new, ending the sentence "… from WIP to Worked." */
  change?: { from: string; to: string }
  /** Under it: the dispositions set, or a deleted note's text (a note added or edited is read in the Notes tab). */
  detail?: string
  /** The queue that alerted. */
  queueId?: string
  /** Where a person did it, Aperia Risk ("Titan") or VisionWeb, as a note shows; none for System. */
  source?: "Titan" | "VisionWeb"
  /** The case it changed, so the case's own Activity Log lists it too. */
  caseId?: string
  /** How the case's own Activity Log says it, without the case's ID: "added comment." for "added comment to case 104882." */
  caseAction?: string
}

const STATUS_WORD: Record<WorkStatus, string> = { unworked: "Unworked", wip: "WIP", worked: "Worked" }

/** A Work Status change as the Activity Log says it, by the field's on-screen name and from the old status to the new:
 *  "changed Work Status from WIP to Worked." */
export function statusChange(from: WorkStatus, to: WorkStatus) {
  return { action: "changed Work Status", change: { from: STATUS_WORD[from], to: STATUS_WORD[to] } }
}

/** Minutes of the day back to a time, such as 1110 to "06:30 PM". */
export function timeOfMinutes(m: number) {
  const h = Math.floor(m / 60) % 24
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${pad(h % 12 || 12)}:${pad(m % 60)} ${h < 12 ? "AM" : "PM"}`
}

/** A "MM/DD/YYYY hh:mm AM" date and time as a number that sorts in time order. */
function sortKeyOf(dateTime: string) {
  const [date, time, half] = dateTime.split(" ")
  const [mm, dd, yyyy] = date.split("/").map(Number)
  return (yyyy * 10000 + mm * 100 + dd) * 1440 + minutesOf(`${time} ${half}`)
}

/** The demo's opening Activity Log: each queue's alert today, the work that stands when the page opens (done after the
 *  alerts it covers; where the data gives no time, a few minutes after the last of them), here and in VisionWeb, and
 *  each note added. */
export function initialActivity(): Record<string, Activity[]> {
  return Object.fromEntries(
    MERCHANTS.map((m) => {
      const alerts = allAlertsForMerchant(m.mid)
      const entries: Activity[] = alerts.map((a) => ({
        id: `al-${a.id}`,
        dateTime: `${REPORT_DATE} ${a.time}`,
        action: a.kind === "Re-Alert" ? "re-alerted merchant." : "alerted merchant.",
        queueId: a.queueId,
      }))
      const at = (mins: number) => `${REPORT_DATE} ${timeOfMinutes(mins)}`
      // The work that stands, each system's on its own alerts: locked to WIP, then (15 minutes later) worked.
      const work = (w: WorkState | undefined, own: Alert[], source: "Titan" | "VisionWeb", key: string) => {
        if (!w || w.status === "unworked" || !w.assignee) return
        const last = Math.max(0, ...own.map((a) => minutesOf(a.time)))
        const done = w.at ? minutesOf(w.at) : last + 25
        const locked = w.status === "worked" ? done - 15 : done
        entries.push({ id: `lk-${key}`, dateTime: at(locked), actor: w.assignee, source, ...statusChange("unworked", "wip") })
        if (w.status === "worked")
          entries.push({ id: `wk-${key}`, dateTime: at(done), actor: w.assignee, source, ...statusChange("wip", "worked"), detail: w.dispositions?.join(", ") })
      }
      work(m.initialWork, alerts.filter((a) => !a.vwViolated), "Titan", m.mid)
      work(VW_WORK[m.mid], alerts.filter((a) => a.vwViolated), "VisionWeb", `vw-${m.mid}`)
      for (const n of INITIAL_NOTES[m.mid] ?? [])
        entries.push({ id: `nt-${n.id}`, dateTime: n.dateTime, actor: n.author, source: n.source, action: "added note." })
      // The cases it starts with: each opening and comment. Newest first, so on a tie the stable sort keeps a comment above
      // its opening.
      for (const c of INITIAL_CASES[m.mid] ?? []) entries.push(...caseActivity(c))
      return [m.mid, entries.sort((a, b) => sortKeyOf(b.dateTime) - sortKeyOf(a.dateTime))]
    })
  )
}

// ---------- Disposition ----------
export const DISPOSITIONS = [
  "Cleared — No Action",
  "Escalated — Phase 2",
  "Contact Merchant",
  "Hold Funds",
  "Termination Recommended",
] as const

export const CURRENT_USER = { name: "Dana Ruiz", email: "dana.ruiz@example.com" }

/** An account number as a user without VisionWeb's full-number permission sees it: the first 6 and last 4 digits. */
export const maskAccount = (account: string) => account.slice(0, 6) + "*".repeat(account.length - 10) + account.slice(-4)

// ---------- Formatting ----------
export function formatCurrency(n: number) {
  const s = Math.abs(n).toLocaleString("en-US", { style: "currency", currency: "USD" })
  return n < 0 ? `(${s})` : s
}

/** "MM/DD/YYYY hh:mm AM": every date and time in the app reads this way, with no seconds. */
export function formatDateTime(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0")
  const h = d.getHours() % 12 || 12
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()} ${pad(h)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`
}

export function formatTime(d: Date) {
  return formatDateTime(d).split(" ").slice(1).join(" ")
}

export function formatSigned(n: number, suffix = "") {
  if (n === 0) return `0${suffix}`
  return `${n > 0 ? "+" : ""}${n}${suffix}`
}

// ---------- Merchant information (VisionWeb) ----------

/**
 * VisionWeb's facts about a merchant, as its Risk Report shows them (demo data): its risk profile, and its account
 * details. Titan shows them beside the MC Score, read only.
 */
export interface MerchantInfo {
  /** Whether the merchant is active: Account Details' Merchant Status. */
  status: "Active" | "Inactive"
  riskProfile: {
    watch: boolean
    /** How many times the merchant was worked in the last 30 days. */
    workedIn30Days?: number
    profile: string
    multiWatch: string
    classification?: string
    multiplier?: string
  }
  account: {
    firstBatchAmount?: number
    firstBatchDate?: string
    lastBatch?: string
    lastStatement?: string
    sicMcc: string
    owner?: string
    phone?: string
    address?: string
    url?: string
    advanceDepositPct?: string
    reserveIndicator?: string
    reserveTarget?: number
  }
}

export const MERCHANT_INFO: Record<string, MerchantInfo> = {
  "492001837716": {
    status: "Active",
    riskProfile: { watch: true, workedIn30Days: 2, profile: "Restaurant", multiWatch: "ISO", classification: "Standard", multiplier: "1.0" },
    account: { firstBatchAmount: 1240.5, firstBatchDate: "03/18/2024", lastBatch: "10/27/2026", lastStatement: "10/01/2026", sicMcc: "5812", owner: "Dana Whitfield", phone: "(402) 555-0148", address: "214 Harbor Ln, Papillion, NE 68046", url: "harborlanebistro.com", reserveIndicator: "No" },
  },
  "492001902245": {
    status: "Active",
    riskProfile: { watch: true, workedIn30Days: 3, profile: "Digital Goods", multiWatch: "ISO", classification: "Elevated", multiplier: "1.5" },
    account: { firstBatchAmount: 310, firstBatchDate: "07/02/2025", lastBatch: "10/28/2026", lastStatement: "10/01/2026", sicMcc: "5816", owner: "Priya Nandakumar", phone: "(512) 555-0193", address: "88 Congress Ave, Austin, TX 78701", url: "apexdigitalgoods.com", advanceDepositPct: "15%", reserveIndicator: "Yes", reserveTarget: 25000 },
  },
  "492001655390": {
    status: "Inactive",
    riskProfile: { watch: false, workedIn30Days: 1, profile: "Auto Service", multiWatch: "No", classification: "Standard" },
    account: { firstBatchAmount: 2875.2, firstBatchDate: "11/23/2022", lastBatch: "10/27/2026", lastStatement: "10/01/2026", sicMcc: "7538", owner: "Luis Ortega", phone: "(614) 555-0127", address: "4410 Northgate Blvd, Columbus, OH 43229", reserveIndicator: "No" },
  },
  "492002114068": {
    status: "Active",
    riskProfile: { watch: false, profile: "Health Retail", multiWatch: "No" },
    account: { firstBatchAmount: 640, firstBatchDate: "05/11/2026", lastBatch: "10/28/2026", lastStatement: "10/01/2026", sicMcc: "5499", phone: "(720) 555-0176", address: "1900 Wazee St, Denver, CO 80202", url: "lumenwellness.co", reserveIndicator: "No" },
  },
  "492002120931": {
    // Boarded 28 days ago: little history yet.
    status: "Active",
    riskProfile: { watch: true, profile: "No-Profile", multiWatch: "No" },
    account: { firstBatchAmount: 4120, firstBatchDate: "10/02/2026", lastBatch: "10/27/2026", sicMcc: "7922", phone: "(305) 555-0102", address: "77 Biscayne Blvd, Miami, FL 33132", url: "coastlinetickets.com", advanceDepositPct: "25%", reserveIndicator: "Yes", reserveTarget: 50000 },
  },
  "492002233417": {
    status: "Active",
    riskProfile: { watch: false, workedIn30Days: 1, profile: "Home Furnishings", multiWatch: "No", classification: "Standard", multiplier: "1.0" },
    account: { firstBatchAmount: 5200, firstBatchDate: "07/26/2021", lastBatch: "10/28/2026", lastStatement: "10/01/2026", sicMcc: "5712", owner: "Grace Lindqvist", phone: "(503) 555-0161", address: "2311 Pinecrest Rd, Portland, OR 97205", url: "pinecresthome.com", reserveIndicator: "No" },
  },
  "492002411208": {
    status: "Active",
    riskProfile: { watch: true, workedIn30Days: 1, profile: "Auto Parts", multiWatch: "No", classification: "Elevated", multiplier: "1.25" },
    account: { firstBatchAmount: 2210, firstBatchDate: "04/14/2026", lastBatch: "10/28/2026", lastStatement: "10/01/2026", sicMcc: "5533", owner: "Tomas Reyes", phone: "(214) 555-0172", address: "910 Elm St, Dallas, TX 75202", reserveIndicator: "No" },
  },
  "492002418734": {
    status: "Active",
    riskProfile: { watch: false, profile: "Restaurant", multiWatch: "No" },
    account: { firstBatchAmount: 415.2, firstBatchDate: "07/03/2026", lastBatch: "10/28/2026", lastStatement: "10/01/2026", sicMcc: "5814", owner: "Ana Whitlock", phone: "(206) 555-0188", address: "1420 Pike St, Seattle, WA 98101", url: "copperleafcafe.com", reserveIndicator: "No" },
  },
  "492002420557": {
    status: "Active",
    riskProfile: { watch: true, workedIn30Days: 2, profile: "Electronics", multiWatch: "ISO", classification: "Elevated", multiplier: "1.5" },
    account: { firstBatchAmount: 6800, firstBatchDate: "09/05/2023", lastBatch: "10/28/2026", lastStatement: "10/01/2026", sicMcc: "5732", owner: "Wen Li", phone: "(408) 555-0154", address: "2200 Mission College Blvd, Santa Clara, CA 95054", url: "northwindelectronics.com", advanceDepositPct: "10%", reserveIndicator: "Yes", reserveTarget: 40000 },
  },
  "492002431190": {
    status: "Active",
    riskProfile: { watch: false, workedIn30Days: 1, profile: "Florist", multiWatch: "No", classification: "Standard", multiplier: "1.0" },
    account: { firstBatchAmount: 180, firstBatchDate: "02/16/2022", lastBatch: "10/28/2026", lastStatement: "10/01/2026", sicMcc: "5992", owner: "June Okafor", phone: "(617) 555-0119", address: "45 Charles St, Boston, MA 02114", url: "bluebirdflorist.com", reserveIndicator: "No" },
  },
  "492002309854": {
    status: "Active",
    riskProfile: { watch: true, workedIn30Days: 2, profile: "Travel", multiWatch: "ISO", classification: "Elevated", multiplier: "1.25" },
    account: { firstBatchAmount: 980, firstBatchDate: "11/06/2025", lastBatch: "10/28/2026", lastStatement: "10/01/2026", sicMcc: "4722", owner: "Marco Bellini", phone: "(212) 555-0139", address: "500 7th Ave, New York, NY 10018", url: "brightlinetravel.com", advanceDepositPct: "20%", reserveIndicator: "Yes", reserveTarget: 30000 },
  },
}
