import apiClient from "./api-client"

export interface FeedbackRequest {
  rating: number
  message: string
}

export interface Feedback extends FeedbackRequest {
  id: number
  createdAt: string
  user: {
    id: number
    email: string
    name: string
    profileImage?: {
      id: number
      name: string
      type: string
      data: string
    }
  }
  event?: {
    id: number
    titre: string
    date: string
    lieu: string
    description: string
    statut: string
    eventImages?: {
      id: number
      name: string
      type: string
      data: string
    }[]
    organizer?: {
      id: number
      user_email: string
      user_name: string
      user_profileImage: any
      organizationName: string
      phoneNumber: string
      primary: boolean
    }
  }
  response?: FeedbackResponse
}

export interface FeedbackResponse {
  id: number
  feedbackId: number
  responseText: string
  respondedBy: number
  respondedAt: string
}

const FeedbackService = {
  // Submit feedback
  submitFeedback: async (userId: number, rating: number, message: string): Promise<Feedback> => {
    try {
      const response = await apiClient.post<Feedback>(
        `/feedback/add/user/${userId}`,
        { rating, message },
        {
          baseURL: "http://localhost:9090/event/api",
        },
      )
      return response.data
    } catch (error) {
      console.error("Error submitting feedback:", error)
      throw error
    }
  },

  // Get feedback by user
  getUserFeedback: async (userId: number): Promise<Feedback[]> => {
    try {
      const response = await apiClient.get<Feedback[]>(`/feedback/user/${userId}`)
      return response.data
    } catch (error) {
      console.error("Error fetching user feedback:", error)

      // For development/testing: Return simulated feedback from localStorage
      if (process.env.NODE_ENV !== "production") {
        const simulatedFeedback: Feedback[] = []

        // Check localStorage for any simulated feedback
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)
          if (key && key.startsWith(`feedback_${userId}_`)) {
            try {
              const storedFeedback = JSON.parse(localStorage.getItem(key) || "")
              if (storedFeedback) {
                simulatedFeedback.push(storedFeedback)
              }
            } catch (e) {
              console.error("Error parsing stored feedback:", e)
            }
          }
        }

        return simulatedFeedback
      }

      return []
    }
  },

  // Get feedback by event
  getEventFeedback: async (eventId: number): Promise<Feedback[]> => {
    try {
      const response = await apiClient.get<Feedback[]>(`/feedback/event/${eventId}`)
      return response.data
    } catch (error) {
      console.error(`Error fetching feedback for event ${eventId}:`, error)

      // For development/testing: Return mock data
      if (process.env.NODE_ENV !== "production") {
        return [
          {
            id: 22,
            rating: 4,
            message: "Great event! I learned a lot and enjoyed the networking opportunities.",
            createdAt: "2025-05-15T09:46:10",
            user: {
              id: 13,
              email: "mouti@gmail.com",
              name: "Ahmed",
              profileImage: {
                id: 6,
                name: "profile.png",
                type: "image/png",
                data: "iVBORw0KGgoAAAANSUhEUgAAAeYAAAJPCAYAAACpaHd0AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAP+lSURBVHhe7P3Z1iXJ",
              },
            },
          },
          {
            id: 23,
            rating: 5,
            message: "Excellent organization and amazing speakers. Looking forward to the next one!",
            createdAt: "2025-05-16T14:22:30",
            user: {
              id: 14,
              email: "sarah@example.com",
              name: "Sarah Johnson",
              profileImage: null,
            },
          },
          {
            id: 24,
            rating: 3,
            message: "Good content but the venue was a bit crowded. Would appreciate more space next time.",
            createdAt: "2025-05-17T11:05:45",
            user: {
              id: 15,
              email: "michael@example.com",
              name: "Michael Brown",
              profileImage: null,
            },
          },
        ]
      }

      return []
    }
  },

  // Check for new responses to user's feedback
  checkForNewResponses: async (userId: number, lastCheckedTime: number): Promise<Feedback[]> => {
    try {
      // Get all user feedback
      const allFeedback = await FeedbackService.getUserFeedback(userId)

      // Filter for feedback with responses newer than lastCheckedTime
      const newResponses = allFeedback.filter(
        (feedback) => feedback.response && new Date(feedback.response.respondedAt).getTime() > lastCheckedTime,
      )

      // For development/testing: Check localStorage for simulated responses
      if (process.env.NODE_ENV !== "production") {
        // Check localStorage for any simulated responses
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)
          if (key && key.startsWith(`feedback_${userId}_`)) {
            try {
              const storedFeedback = JSON.parse(localStorage.getItem(key) || "")
              if (
                storedFeedback &&
                storedFeedback.response &&
                new Date(storedFeedback.response.respondedAt).getTime() > lastCheckedTime
              ) {
                // Add to new responses if not already included
                if (!newResponses.some((f) => f.id === storedFeedback.id)) {
                  newResponses.push(storedFeedback)
                }
              }
            } catch (e) {
              console.error("Error parsing stored feedback:", e)
            }
          }
        }
      }

      return newResponses
    } catch (error) {
      console.error("Error checking for new responses:", error)

      // For development/testing: Return simulated responses from localStorage
      if (process.env.NODE_ENV !== "production") {
        const simulatedResponses: Feedback[] = []

        // Check localStorage for any simulated responses
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)
          if (key && key.startsWith(`feedback_${userId}_`)) {
            try {
              const storedFeedback = JSON.parse(localStorage.getItem(key) || "")
              if (
                storedFeedback &&
                storedFeedback.response &&
                new Date(storedFeedback.response.respondedAt).getTime() > lastCheckedTime
              ) {
                simulatedResponses.push(storedFeedback)
              }
            } catch (e) {
              console.error("Error parsing stored feedback:", e)
            }
          }
        }

        return simulatedResponses
      }

      return []
    }
  },
}

export default FeedbackService
