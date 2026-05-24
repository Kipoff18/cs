"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"

import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"

interface SiteChromeProps {
  children: ReactNode
}

export default function SiteChrome({ children }: SiteChromeProps) {
  const pathname = usePathname()
  const isAdmin = pathname?.startsWith("/admin")

  if (isAdmin) {
    return <>{children}</>
  }

  return (
    <>
      <Navbar />
      <div id="main-content" tabIndex={-1} className="min-h-screen">
        {children}
      </div>
      <Footer />
      <div className="fixed left-[calc((100vw-1280px)/2)] top-0 h-screen border-l border-dashed border-neutral-100/15" />
      <div className="fixed right-[calc((100vw-1280px)/2)] top-0 h-screen border-l border-dashed border-neutral-100/15" />
    </>
  )
}
