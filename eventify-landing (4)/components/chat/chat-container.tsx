"use client"
import Link from "next/link"
import { MessageCircle } from "lucide-react"

export function ChatContainer() {
  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Link href="/chats">
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all hover:scale-105 cursor-pointer">
          <MessageCircle className="h-7 w-7 text-white" />
        </div>
      </Link>
    </div>
  )
}
