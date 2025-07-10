"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-right"
      expand={true}
      richColors={true}
      closeButton={true}
      toastOptions={{
        style: {
          background: theme === "dark" ? "#1f2937" : "#ffffff",
          color: theme === "dark" ? "#f9fafb" : "#111827",
          border: theme === "dark" ? "1px solid #374151" : "1px solid #e5e7eb",
          fontSize: "14px",
          padding: "16px",
          borderRadius: "8px",
          boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
        },
        className: "my-toast",
      }}
      style={
        {
          "--normal-bg": theme === "dark" ? "#1f2937" : "#ffffff",
          "--normal-text": theme === "dark" ? "#f9fafb" : "#111827",
          "--normal-border": theme === "dark" ? "#374151" : "#e5e7eb",
          "--success-bg": "#10b981",
          "--success-text": "#ffffff",
          "--error-bg": "#ef4444",
          "--error-text": "#ffffff",
          "--warning-bg": "#f59e0b",
          "--warning-text": "#ffffff",
          "--info-bg": "#3b82f6",
          "--info-text": "#ffffff",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
