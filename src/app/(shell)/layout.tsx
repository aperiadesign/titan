import { AppMain, SidebarProvider, Toaster, TooltipProvider } from "aperia-ds5"
import { AppPanes } from "@/components/titan/app-panes"
import { AppSidebar } from "@/components/titan/app-sidebar"
import { DqDetailsDialog } from "@/components/titan/dq-details-dialog"
import { TitanProvider } from "@/lib/store"

/** The sidebar and the pane around every page except Login. */
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <TitanProvider>
      <TooltipProvider>
        <SidebarProvider className="h-svh min-h-0" style={{ "--sidebar-width": "16.5rem" } as React.CSSProperties}>
          <AppSidebar />
          <AppMain>
            <AppPanes>{children}</AppPanes>
          </AppMain>
        </SidebarProvider>
        <DqDetailsDialog />
        <Toaster position="top-right" offset={24} mobileOffset={16} toastOptions={{ className: "titan-toast" }} />
      </TooltipProvider>
    </TitanProvider>
  )
}
