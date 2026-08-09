import type React from "react"
import ErrorBoundary from "@/components/error-boundary"
import { ChatContainer } from "@/components/chat/chat-container"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ErrorBoundary>
      {children}
      <ChatContainer />
    </ErrorBoundary>
  )
}
