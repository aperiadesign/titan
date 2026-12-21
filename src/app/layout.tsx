import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

import { AppMain, SidebarProvider } from "aperia-ds5"
import { Toaster } from "aperia-ds5"
import { ThemeProvider } from "aperia-ds5/theme-provider"
import { TooltipProvider } from "aperia-ds5"
import { AppPanes } from "@/components/titan/app-panes"
import { AppSidebar } from "@/components/titan/app-sidebar"
import { DqDetailsDialog } from "@/components/titan/dq-details-dialog"
import { TitanProvider } from "@/lib/store"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] })

// A tab's title is short: the feature, then the app, such as "Alerted Merchants · Aperia Risk", never a record's name.
// The feature comes first, so a narrow tab still shows it (scripts/page-titles.test.mjs checks).
export const metadata: Metadata = {
  title: { default: "Aperia Risk", template: "%s · Aperia Risk" },
  description: "Aperia Risk: Mastercard detection queues and alerted merchants. On the Ask Nanci platform.",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: browser extensions (e.g. crypto wallets, password managers) inject
    // attributes on <html>/<body> before React hydrates. This only silences attribute diffs on these two tags.
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`} suppressHydrationWarning>
        {/* Light or Dark, switched in the account menu (or with D) and kept in this browser. No System: the app starts
            Light, whatever the device is set to. */}
        <ThemeProvider defaultTheme="light" enableSystem={false}>
          <TitanProvider>
            <TooltipProvider>
              <SidebarProvider className="h-svh min-h-0" style={{ "--sidebar-width": "16.5rem" } as React.CSSProperties}>
                <AppSidebar />
                <AppMain>
                  <AppPanes>{children}</AppPanes>
                </AppMain>
              </SidebarProvider>
              <DqDetailsDialog />
              <Toaster
                position="top-right"
                offset={24}
                mobileOffset={16}
                toastOptions={{ className: "titan-toast" }}
              />
            </TooltipProvider>
          </TitanProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
