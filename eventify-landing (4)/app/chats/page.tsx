"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import DashboardNavbar from "@/components/dashboard-navbar"
import { ChatSidebar } from "@/components/chat/chat-sidebar"
import { ChatWindow } from "@/components/chat/chat-window"
import AuthService from "@/services/auth-service"
import type { Group, User } from "@/services/chat-service"

export default function ChatsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      if (!AuthService.isAuthenticated()) {
        router.push("/")
        return
      }

      try {
        const user = await AuthService.getCurrentUser()
        if (user) {
          setCurrentUser({
            id: user.id,
            name: user.name,
            email: user.email,
          })
        } else {
          AuthService.logout()
          router.push("/")
        }
      } catch (error) {
        console.error("Error getting user data:", error)
        AuthService.logout()
        router.push("/")
      }
    }

    checkAuth()
  }, [router])

  const handleGroupSelect = (group: Group) => {
    setSelectedGroup(group)
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <DashboardNavbar />

      <div className="flex flex-1 overflow-hidden">
        <div className="w-80 border-r bg-white">
          <div className="p-4 border-b">
            <h1 className="text-2xl font-bold text-purple-800">Messages</h1>
          </div>
          <ChatSidebar userId={currentUser.id} onGroupSelect={handleGroupSelect} selectedGroupId={selectedGroup?.id} />
        </div>

        <div className="flex-1">
          {selectedGroup ? (
            <ChatWindow group={selectedGroup} currentUser={currentUser} fullPage={true} />
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                <svg
                  className="w-8 h-8 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  ></path>
                </svg>
              </div>
              <h2 className="text-xl font-semibold mb-2">Your Messages</h2>
              <p className="text-gray-500 text-center mb-6">Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
