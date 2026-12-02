import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

import { AppMain, AppPane, SidebarProvider } from "aperia-ds5"
import { Toaster } from "aperia-ds5"
import { TooltipProvider } from "aperia-ds5"
import { AppFrame } from "@/components/titan/app-frame"
import { AppSidebar } from "@/components/titan/app-sidebar"
import { DqDetailsDialog } from "@/components/titan/dq-details-dialog"
import { TitanProvider } from "@/lib/store"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] })

// Each page's tab title says where users are, most specific first, so a narrow tab still shows it: "Harbor Lane Bistro
// LLC · Alerted Merchants · Aperia Risk". Every page sets its part (scripts/page-titles.test.mjs checks).
export const metadata: Metadata = {
  title: { default: "Aperia Risk", template: "%s · Aperia Risk" },
  description: "Aperia Risk: Mastercard queues and alerted merchants. On the Ask Nanci platform.",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: browser extensions (e.g. crypto wallets, password managers) inject
    // attributes on <html>/<body> before React hydrates. This only silences attribute diffs on these two tags.
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`} suppressHydrationWarning>
        <TitanProvider>
          <TooltipProvider>
            <SidebarProvider className="h-svh min-h-0" style={{ "--sidebar-width": "16.5rem" } as React.CSSProperties}>
              <AppSidebar />
              <AppMain>
                <AppPane>
                  <AppFrame>{children}</AppFrame>
                </AppPane>
              </AppMain>
            </SidebarProvider>
            <DqDetailsDialog />
            <Toaster
              theme="light"
              position="top-right"
              offset={24}
              mobileOffset={16}
              toastOptions={{ className: "titan-toast" }}
            />
          </TooltipProvider>
        </TitanProvider>
      </body>
    </html>
  )
}
