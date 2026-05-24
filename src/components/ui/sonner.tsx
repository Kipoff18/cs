"use client"

import type { ComponentProps } from "react"
import { Toaster as Sonner } from "sonner"

type ToasterProps = ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-neutral-900 group-[.toaster]:text-neutral-100 group-[.toaster]:border-neutral-700",
          description: "group-[.toast]:text-neutral-400",
          actionButton:
            "group-[.toast]:bg-neutral-100 group-[.toast]:text-neutral-900",
          cancelButton:
            "group-[.toast]:bg-neutral-800 group-[.toast]:text-neutral-300",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
