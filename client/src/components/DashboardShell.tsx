'use client'

import { useState } from 'react'
import ProtectedRoute from './ProtectedRoute'
import DashboardSidebar from './DashboardSidebar'
import DashboardNavbar from './DashboardNavbar'

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <ProtectedRoute>
      <div className="min-h-screen md:flex">
        <DashboardSidebar open={open} onClose={() => setOpen(false)} />
        <div className="min-w-0 flex-1">
          <DashboardNavbar onMenu={() => setOpen(true)} />
          <main className="mx-auto max-w-5xl p-4 md:p-8">{children}</main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
