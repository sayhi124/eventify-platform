import apiClient from "./api-client"

// Types
export interface ProfileImage {
  id: number
  name: string
  type: string
  data: string
}

export interface EventFeedback {
  id: number
  rating: number
  message: string
createdAt: string
  userId: number
  eventId?: number
  event?: {
    id: number
    titre: string
    date: string
  }
}

const ProfileService = {
  // Get profile image
  getProfileImage: async (userId: number): Promise<string | null> => {
    try {
      const response = await apiClient.get(`/images/GetProfileImage/${userId}`, {
        responseType: "arraybuffer",
      })

      const contentType = response.headers["content-type"]
      const buffer = Buffer.from(response.data, "binary").toString("base64")
      return `data:${contentType};base64,${buffer}`
    } catch (error) {
      console.error("Error fetching profile image:", error)
      return null
    }
  },

  // Upload profile image
  uploadProfileImage: async (userId: number, file: File): Promise<boolean> => {
    try {
      const formData = new FormData()
      formData.append("image", file)

      await apiClient.post(`/images/uploadProfileImage/${userId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })
      return true
    } catch (error) {
      console.error("Error uploading profile image:", error)
      return false
    }
  },

  // Update profile image
  updateProfileImage: async (userId: number, file: File): Promise<boolean> => {
    try {
      const formData = new FormData()
      formData.append("image", file)

      await apiClient.put(`/images/updateProfileImage/${userId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })
      return true
    } catch (error) {
      console.error("Error updating profile image:", error)
      return false
    }
  },

  // Delete profile image
  deleteProfileImage: async (userId: number): Promise<boolean> => {
    try {
      await apiClient.delete(`/images/deleteProfileImage/${userId}`)
      return true
    } catch (error) {
      console.error("Error deleting profile image:", error)
      return false
    }
  },

  // Submit event feedback
  submitEventFeedback: async (userId: number, eventId: number, rating: number, message: string): Promise<boolean> => {
    try {
      const params = new URLSearchParams()
      params.append("rating", rating.toString())
      params.append("message", message)
      params.append("userId", userId.toString())
      params.append("eventId", eventId.toString())

      await apiClient.post("/feedback/event", params, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      })
      return true
    } catch (error) {
      console.error("Error submitting event feedback:", error)
      return false
    }
  },

  // Get user's event feedbacks
  getUserEventFeedbacks: async (userId: number): Promise<EventFeedback[]> => {
    try {
      const response = await apiClient.get(`/feedback/user/${userId}/events`)
      return response.data
    } catch (error) {
      console.error("Error fetching user event feedbacks:", error)
      return []
    }
  },

  // Get user's general feedbacks
  getUserFeedbacks: async (userId: number): Promise<EventFeedback[]> => {
    try {
      const response = await apiClient.get(`/feedback/user/${userId}`)
      return response.data
    } catch (error) {
      console.error("Error fetching user feedbacks:", error)
      return []
    }
  },

  // Get user's app feedbacks
  getUserAppFeedbacks: async (userId: number): Promise<EventFeedback[]> => {
    try {
      const response = await apiClient.get(`/feedback/user/${userId}/app`)
      return response.data
    } catch (error) {
      console.error("Error fetching user app feedbacks:", error)
      return []
    }
  },
}

export default ProfileService
