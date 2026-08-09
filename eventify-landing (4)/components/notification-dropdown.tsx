"use client"

import { useEffect, useState, useRef } from "react"
import { Bell, X, Calendar, MessageSquare, Award, Gift, Info } from "lucide-react"
import NotificationService, { type Notification } from "@/services/notification-service"
import { useRouter } from "next/navigation"
import { useOnClickOutside } from "@/hooks/use-click-outside"

interface Props {
  userId: number
}

// Format relative time function
function formatRelativeTime(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()
  const diff = (now.getTime() - date.getTime()) / 1000

  if (isNaN(diff)) return "Invalid date"

  const units = [
    { label: "year", seconds: 31536000 },
    { label: "month", seconds: 2592000 },
    { label: "week", seconds: 604800 },
    { label: "day", seconds: 86400 },
    { label: "hour", seconds: 3600 },
    { label: "minute", seconds: 60 },
    { label: "second", seconds: 1 },
  ]

  for (const unit of units) {
    const value = Math.floor(diff / unit.seconds)
    if (value >= 1) {
      return `${value} ${unit.label}${value > 1 ? "s" : ""} ago`
    }
  }

  return "Just now"
}

export function NotificationDropdown({ userId }: Props) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // Close dropdown when clicking outside
  useOnClickOutside(dropdownRef, () => setOpen(false))

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (open) {
      fetchNotifications()
    }
  }, [open, userId])

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const data = await NotificationService.getNotificationsByUser(userId)
      setNotifications(data)
    } catch (error) {
      console.error("Error fetching notifications:", error)
    } finally {
      setLoading(false)
    }
  }

  // Get unread count
  const unreadCount = notifications.filter((n) => !n.read).length

  // Get notification icon based on type
  const getNotificationIcon = (type: string) => {
    switch (type.toUpperCase()) {
      case "EVENT_UPDATE":
      case "REMINDER":
        return <Calendar className="w-5 h-5 text-blue-500" />
      case "COMMENT":
        return <MessageSquare className="w-5 h-5 text-green-500" />
      case "SPONSORSHIP":
        return <Award className="w-5 h-5 text-yellow-500" />
      case "WELCOME":
        return <Gift className="w-5 h-5 text-purple-500" />
      default:
        return <Info className="w-5 h-5 text-gray-500" />
    }
  }

  // Handle notification click
  const handleNotificationClick = (notification: Notification) => {
    // Navigate based on notification type
    switch (notification.type.toUpperCase()) {
      case "EVENT_UPDATE":
      case "REMINDER":
        router.push("/events")
        break
      case "COMMENT":
        router.push("/feed")
        break
      case "SPONSORSHIP":
        router.push("/sponsorship")
        break
      default:
        router.push("/dashboard")
    }
    setOpen(false)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        className="relative p-2 rounded-full text-gray-700 hover:bg-gray-100 hover:text-purple-700 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50"
        onClick={() => setOpen(!open)}
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-medium text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-[28rem] bg-white shadow-lg rounded-lg border border-gray-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-5 duration-300">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-800">Notifications</h3>
            <button
              onClick={() => setOpen(false)}
              className="text-gray-500 hover:text-gray-700 focus:outline-none"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-y-auto max-h-[calc(28rem-4rem)]">
            {loading ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
                <Bell className="w-12 h-12 text-gray-300 mb-2" />
                <p className="text-gray-500">No notifications yet</p>
                <p className="text-xs text-gray-400 mt-1">We'll notify you when something happens</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {notifications.map((notification) => (
                  <li
                    key={notification.id}
                    className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${!notification.read ? "bg-purple-50" : ""}`}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-1">{getNotificationIcon(notification.type)}</div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm text-gray-800 ${!notification.read ? "font-medium" : ""}`}>
                          {notification.contenu}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">{formatRelativeTime(notification.date)}</p>
                      </div>
                      {!notification.read && <div className="w-2 h-2 rounded-full bg-purple-600 mt-2"></div>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
