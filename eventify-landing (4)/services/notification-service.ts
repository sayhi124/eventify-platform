import apiClient from "./api-client"

export interface Notification {
  id: number
  contenu: string
  date: string
  type: string
  read?: boolean
}

const NotificationService = {
  getNotificationsByUser: async (userId: number): Promise<Notification[]> => {
    try {
      const response = await apiClient.get<Notification[]>(`/notifications/user/${userId}`)
      // Sort by date, newest first
      return response.data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    } catch (error) {
      console.error("Error fetching notifications:", error)

      // Return mock data for development
      if (process.env.NODE_ENV !== "production") {
        return getMockNotifications()
      }

      return []
    }
  },
}

// Mock data for development
function getMockNotifications(): Notification[] {
  return [
    {
      id: 1,
      contenu: "Welcome to Eventify! Start exploring events near you.",
      date: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
      type: "WELCOME",
      read: false,
    },
    {
      id: 2,
      contenu: "Your event 'Tech Conference 2025' has been created successfully.",
      date: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
      type: "EVENT_UPDATE",
      read: false,
    },
    {
      id: 3,
      contenu: "Someone replied to your comment on 'Tech Conference 2025'",
      date: new Date(Date.now() - 43200000).toISOString(), // 12 hours ago
      type: "COMMENT",
      read: true,
    },
    {
      id: 4,
      contenu: "New sponsorship proposal received for 'Music Festival'",
      date: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
      type: "SPONSORSHIP",
      read: false,
    },
    {
      id: 5,
      contenu: "Reminder: Event 'Tech Conference 2025' is happening tomorrow at Convention Center",
      date: new Date(Date.now() - 259200000).toISOString(), // 3 days ago
      type: "REMINDER",
      read: true,
    },
  ]
}

export default NotificationService
