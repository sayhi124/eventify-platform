import axios from "axios"
import { toast } from "@/components/ui/use-toast"

// Create an axios instance with default config
const apiClient = axios.create({
  baseURL: "http://localhost:9090/event/api", // make sure this doesn't have a duplicate
  headers: {
    Accept: "application/json",
  },
  timeout: 10000,
  withCredentials: false,
})

// Add a request interceptor to include JWT token in requests
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token")
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Log the request for debugging
    console.log(`Making ${config.method?.toUpperCase()} request to: ${config.baseURL}${config.url}`)

    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

// Add a response interceptor to handle token expiration
apiClient.interceptors.response.use(
  (response) => {
    return response
  },
  async (error) => {
    // Log the error for debugging
    console.error("API Error:", error.message)
    if (error.response) {
      console.error("Status:", error.response.status)
      console.error("Data:", error.response.data)
    }

    // Handle 401 Unauthorized errors (token expired)
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token")
      localStorage.removeItem("userData")
      toast({
        title: "Session Expired",
        description: "Your session has expired. Please sign in again.",
        variant: "destructive",
      })
      window.location.href = "/" // Redirect to home page
    }

    // Handle 403 Forbidden errors
    if (error.response && error.response.status === 403) {
      console.error("Permission denied:", error.response.data)
      // We'll let the component handle this error
    }

    // Handle 404 Not Found errors
    if (error.response && error.response.status === 404) {
      console.error("Resource not found:", error.config.url)
      // We'll let the component handle this error
    }

    // Handle network errors
    if (!error.response) {
      console.error("Network Error:", error.message)
      console.log("Using mock data due to network error")

      // Check the requested URL to determine what mock data to return
      const url = error.config?.url || ""
      const method = error.config?.method || "get"

      if (url.includes("/posts")) {
        return Promise.resolve({
          data: getMockPosts(),
        })
      }

      if (url.includes("/events/all") || url.includes("/events")) {
        return Promise.resolve({
          data: getMockEvents(),
        })
      }

      if (url.includes("/images/by-event/")) {
        return Promise.resolve({
          data: getMockImages(),
        })
      }

      // Mock comment response
      if (url.includes("/comments/add")) {
        return Promise.resolve({
          data: {
            id: Math.floor(Math.random() * 1000),
            body: "Your comment has been added (mock response)",
            created: new Date().toISOString(),
            user: {
              id: 1,
              name: "Current User",
              email: "user@example.com",
            },
          },
        })
      }

      // Default mock response for any other endpoint
      return Promise.resolve({
        data: { message: "Mock response for " + url },
      })
    }

    return Promise.reject(error)
  },
)

// Mock data functions
function getMockPosts() {
  return [
    {
      id: 1,
      title: "Tech Conference 2025 Announcement",
      body: "We're excited to announce our upcoming tech conference! Join us for three days of inspiring talks, workshops, and networking opportunities.",
      created: new Date().toISOString(),
      user: {
        id: 1,
        name: "Tech Events Organizer",
        email: "organizer@example.com",
      },
      evenement: {
        id: 1,
        titre: "Tech Conference 2025",
        date: "2025-09-15",
        lieu: "San Francisco Convention Center",
        description: "The biggest tech event of the year with industry leaders and innovators.",
        statut: "upcoming",
      },
      likedByUsers: [],
      images: [
        {
          id: 1,
          name: "tech-conference.jpg",
          type: "image/jpeg",
          data: "", // Base64 data would be here
        },
      ],
      commensts: [],
    },
    {
      id: 2,
      title: "Music Festival Lineup Revealed",
      body: "We're thrilled to reveal the lineup for this year's music festival! Check out the amazing artists who will be performing.",
      created: new Date(Date.now() - 86400000).toISOString(),
      user: {
        id: 2,
        name: "Music Festival Team",
        email: "music@example.com",
      },
      evenement: {
        id: 2,
        titre: "Summer Music Festival",
        date: "2025-07-20",
        lieu: "Central Park",
        description: "A three-day music festival featuring top artists from around the world.",
        statut: "upcoming",
      },
      likedByUsers: [],
      images: [
        {
          id: 2,
          name: "music-festival.jpg",
          type: "image/jpeg",
          data: "", // Base64 data would be here
        },
        {
          id: 3,
          name: "music-festival-2.jpg",
          type: "image/jpeg",
          data: "", // Base64 data would be here
        },
      ],
      commensts: [
        {
          id: 1,
          body: "Can't wait for this! The lineup looks amazing!",
          created: new Date(Date.now() - 43200000).toISOString(),
          user: {
            id: 3,
            name: "Music Fan",
            email: "fan@example.com",
          },
        },
      ],
    },
  ]
}

function getMockEvents() {
  return [
    {
      id: 1,
      titre: "Tech Conference 2025",
      date: "2025-09-15",
      lieu: "San Francisco Convention Center",
      description: "The biggest tech event of the year with industry leaders and innovators.",
      statut: "upcoming",
    },
    {
      id: 2,
      titre: "Summer Music Festival",
      date: "2025-07-20",
      lieu: "Central Park",
      description: "A three-day music festival featuring top artists from around the world.",
      statut: "upcoming",
    },
    {
      id: 3,
      titre: "Startup Pitch Competition",
      date: "2025-08-10",
      lieu: "Innovation Hub",
      description: "Entrepreneurs pitch their startup ideas to a panel of investors and industry experts.",
      statut: "upcoming",
    },
    {
      id: 4,
      titre: "Art Exhibition",
      date: "2025-09-05",
      lieu: "Metropolitan Gallery",
      description: "Featuring contemporary works from emerging artists around the globe.",
      statut: "upcoming",
    },
    {
      id: 5,
      titre: "Food & Wine Festival",
      date: "2025-10-12",
      lieu: "Riverfront Park",
      description: "Sample cuisine and beverages from top chefs and wineries in a beautiful outdoor setting.",
      statut: "planned",
    },
  ]
}

function getMockImages() {
  return [
    {
      id: 1,
      name: "event-image.jpg",
      type: "image/jpeg",
      data: "", // Base64 data would be here
    },
  ]
}

export default apiClient
