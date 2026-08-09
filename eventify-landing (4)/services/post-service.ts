import apiClient from "./api-client"

export interface Image {
  id: number
  name: string
  type: string
  data: string
}

export interface Post {
  id: number
  title: string
  body: string
  created: string
  user: {
    id: number
    name: string
    email: string
  }
  evenement: {
    id: number
    titre: string
    date: string
    lieu: string
    description: string
    statut: string
    images?: string[]
  }
  likedByUsers: any[]
  images: Image[]
  commensts: any[]
}

export const PostService = {
  getAllPosts: async (): Promise<Post[]> => {
    try {
      const response = await apiClient.get<Post[]>("/posts")
      return response.data
    } catch (error) {
      console.error("Error fetching posts:", error)
      return []
    }
  },

  getPostsByEvent: async (eventId: number): Promise<Post[]> => {
    try {
      console.log(`Fetching posts for event ID: ${eventId}`)
      const response = await apiClient.get<Post[]>(`/posts/by-event/${eventId}`)

      // Process posts to ensure they have the correct structure
      const processedPosts = response.data.map((post) => ({
        ...post,
        likesCount: post.likedByUsers?.length || 0,
        commensts: post.commensts || [], // Ensure commensts is always an array
      }))

      console.log(`Retrieved ${processedPosts.length} posts for event ${eventId}`)
      return processedPosts
    } catch (error: any) {
      console.error(`Error fetching posts for event ${eventId}:`, error)

      // Provide more detailed error logging
      if (error.response) {
        console.error(`Status: ${error.response.status}`)
        console.error(`Data:`, error.response.data)
      } else if (error.request) {
        console.error(`No response received:`, error.request)
      } else {
        console.error(`Error message:`, error.message)
      }

      return []
    }
  },

  likePost: async (postId: number, userId: number): Promise<void> => {
    try {
      await apiClient.post(`/posts/${postId}/like/${userId}`)
    } catch (error) {
      console.error("Error liking post:", error)
      throw error
    }
  },

  unlikePost: async (postId: number, userId: number): Promise<void> => {
    try {
      await apiClient.delete(`/posts/${postId}/unlike/${userId}`)
    } catch (error) {
      console.error("Error unliking post:", error)
      throw error
    }
  },

  updatePost: async (postId: number, updatedPost: { title: string; body: string }): Promise<boolean> => {
    try {
      await apiClient.put(`/posts/update/${postId}`, updatedPost)
      return true
    } catch (error) {
      console.error("Error updating post:", error)
      throw error
    }
  },

  deletePost: async (postId: number): Promise<boolean> => {
    try {
      await apiClient.delete(`/posts/delete/${postId}`)
      return true
    } catch (error) {
      console.error("Error deleting post:", error)
      throw error
    }
  },
}
