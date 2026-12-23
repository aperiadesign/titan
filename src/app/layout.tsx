import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

import { ThemeProvider } from "aperia-ds5/theme-provider"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] })

// A tab's title is short: the feature, then the app, such as "Alerted Merchants · Titan Risk", never a record's name.
// The feature comes first, so a narrow tab still shows it (scripts/page-titles.test.mjs checks).
export const metadata: Metadata = {
  title: { default: "Titan Risk", template: "%s · Titan Risk" },
  description: "Titan Risk: Mastercard detection queues and alerted merchants. On the Ask Nanci platform.",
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
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
