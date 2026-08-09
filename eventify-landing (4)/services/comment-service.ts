import apiClient from "./api-client"

// Types for comments
export interface User {
  id: number
  name: string
  email: string
}

export interface Comment {
  id: number
  body: string
  created: string
  user: User
}

// Comment service
const CommentService = {
  // Get comments for a post
  getCommentsByPost: async (postId: number): Promise<Comment[]> => {
    try {
      // Use an absolute URL to bypass the baseURL configuration
      const response = await apiClient.get<Comment[]>(`/event/comments/post/${postId}`, {
        baseURL: "http://localhost:9090",
      })
      return response.data
    } catch (error) {
      console.error(`Error fetching comments for post ${postId}:`, error)
      return []
    }
  },

  // Add a comment to a post
  addComment: async (userId: number, postId: number, commentText: string): Promise<Comment | null> => {
    try {
      // Get the token from localStorage
      const token = localStorage.getItem("token")

      if (!token) {
        throw new Error("Authentication token not found")
      }

      // Create the comment data - using form data format
      const formData = new URLSearchParams()
      formData.append("body", commentText)

      // Use an absolute URL to bypass the baseURL configuration
      const response = await apiClient.post(`/event/comments/add/user/${userId}/post/${postId}`, formData, {
        baseURL: "http://localhost:9090",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Bearer ${token}`,
        },
      })

      return response.data
    } catch (error) {
      console.error(`Error adding comment to post ${postId}:`, error)
      throw error
    }
  },

  // Alternative method using JSON format
  addCommentJson: async (userId: number, postId: number, commentText: string): Promise<Comment | null> => {
    try {
      const commentData = {
        body: commentText,
      }

      // Use an absolute URL to bypass the baseURL configuration
      const response = await apiClient.post(`/event/comments/add/user/${userId}/post/${postId}`, commentData, {
        baseURL: "http://localhost:9090",
      })
      return response.data
    } catch (error) {
      console.error(`Error adding comment to post ${postId}:`, error)
      throw error
    }
  },
}

export default CommentService
