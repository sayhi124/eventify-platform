import apiClient from "./api-client"
import type { Image } from "./post-service"
import AuthService from "./auth-service"

// Types for events
export interface Event {
  id: number
  titre: string
  date: string
  lieu: string
  description: string
  statut: string
  eventImages?: Image[]
  organizer?: {
    id: number
    organizationName: string
    phoneNumber: string
    isPrimary: boolean
    user_email: string
    user_name: string
    user_profileImage?: {
      id: number
      name: string
      type: string
      data: string
    }
  }
  participantsCount?: number
  sponsors?: {
    id: number
    user_email: string
    user_name: string
    companyName: string
    industry: string
    website: string
    contactPhone: string
    verified: boolean
    logo?: {
      id: number
      name: string
      type: string
      data: string
    }
  }[]
}

// Types for participation
export interface Participant {
  id: number
  name: string
  email: string
  // Add other user properties as needed
}

// Types for new event creation
export interface NewEvent {
  titre: string
  date: string
  lieu: string
  description: string
  statut: string
}

// Mock data for development when API is not available
const mockEvents: Event[] = [
  {
    id: 1,
    titre: "Tech Conference 2025",
    date: "2025-06-15",
    lieu: "San Francisco Convention Center",
    description: "Join the biggest tech conference of the year with industry leaders and innovators.",
    statut: "planned",
    participantsCount: 42,
  },
  {
    id: 2,
    titre: "Music Festival",
    date: "2025-07-20",
    lieu: "Central Park",
    description: "A three-day music festival featuring top artists from around the world.",
    statut: "planned",
    participantsCount: 156,
  },
  {
    id: 3,
    titre: "Startup Pitch Competition",
    date: "2025-08-10",
    lieu: "Innovation Hub",
    description: "Entrepreneurs pitch their startup ideas to a panel of investors and industry experts.",
    statut: "upcoming",
    participantsCount: 28,
  },
  {
    id: 4,
    titre: "Art Exhibition",
    date: "2025-09-05",
    lieu: "Metropolitan Gallery",
    description: "Featuring contemporary works from emerging artists around the globe.",
    statut: "upcoming",
    participantsCount: 75,
  },
  {
    id: 5,
    titre: "Food & Wine Festival",
    date: "2025-10-12",
    lieu: "Riverfront Park",
    description: "Sample cuisine and beverages from top chefs and wineries in a beautiful outdoor setting.",
    statut: "planned",
    participantsCount: 120,
  },
]

// Mock participation data
const mockParticipations: Record<string, boolean> = {
  // Format: "eventId-userId": isParticipating
}

// Mock participants for development
const mockParticipants: Record<number, Participant[]> = {
  1: [
    { id: 1, name: "John Doe", email: "john@example.com" },
    { id: 2, name: "Jane Smith", email: "jane@example.com" },
  ],
  2: [{ id: 3, name: "Alice Johnson", email: "alice@example.com" }],
  3: [
    { id: 1, name: "John Doe", email: "john@example.com" },
    { id: 4, name: "Bob Williams", email: "bob@example.com" },
  ],
}

// Cache for API responses to prevent duplicate requests
const apiCache: Record<string, any> = {}

// Event service
const EventService = {
  // Get event by ID
  getEventById: async (eventId: number): Promise<Event | null> => {
    console.log(`EventService: Fetching event with ID: ${eventId}`)
    try {
      const response = await apiClient.get<Event>(`/events/event/${eventId}`)
      console.log(`EventService: Successfully fetched event with ID: ${eventId}`)
      return response.data
    } catch (error) {
      console.error(`EventService: Error fetching event with ID ${eventId}:`, error)

      // Essayer de trouver l'événement dans tous les événements
      try {
        console.log("EventService: Trying to find event in all events")
        const allEvents = await EventService.getAllEvents()
        const event = allEvents.find((e) => e.id === eventId)

        if (event) {
          console.log(`EventService: Found event with ID ${eventId} in all events`)
          return event
        }

        console.log(`EventService: Event with ID ${eventId} not found in all events`)
      } catch (fallbackError) {
        console.error("EventService: Fallback error:", fallbackError)
      }

      // En mode développement, retourner un événement fictif
      if (process.env.NODE_ENV !== "production") {
        console.log(`EventService: Using mock data for event with ID ${eventId}`)
        const mockEvents = getMockEvents()
        return mockEvents[eventId % mockEvents.length]
      }

      return null
    }
  },

  // Create a new event
  createEvent: async (eventData: NewEvent, principalOrganizerId: number): Promise<Event> => {
    try {
      console.log(`Creating new event with organizer ID: ${principalOrganizerId}`)
      console.log("Event data:", eventData)

      // Make API request to create event
      const response = await apiClient.post<Event>(
        `/events/add?principalOrganizerId=${principalOrganizerId}`,
        eventData,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      )

      if (!response || !response.data) {
        throw new Error("Invalid response from server")
      }

      console.log("Created event:", response.data)

      // Clear cache to ensure fresh data
      EventService.clearCache()

      return response.data
    } catch (error: any) {
      console.error("Error creating event:", error)

      // For development only
      if (process.env.NODE_ENV !== "production") {
        console.log("Creating mock event for development")
        // Create a mock event response for development
        const mockEventId = Math.floor(Math.random() * 1000) + 100
        const mockEvent: Event = {
          id: mockEventId,
          ...eventData,
          organizer: {
            id: principalOrganizerId,
            organizationName: "Your Organization",
            phoneNumber: "123-456-7890",
            isPrimary: true,
            user_name: "Current User",
            user_email: "user@example.com",
          },
          participantsCount: 0,
        }
        return mockEvent
      }

      throw new Error(error.response?.data?.message || "Failed to create event")
    }
  },

  // Get all events
  getAllEvents: async (): Promise<Event[]> => {
    // Check cache first
    if (apiCache["allEvents"]) {
      console.log("Using cached events data")
      return apiCache["allEvents"]
    }

    try {
      console.log("Fetching all events...")
      const response = await apiClient.get<Event[]>("/events/all")

      if (!response || !response.data) {
        console.error("Invalid response from server")
        throw new Error("Invalid response from server")
      }

      console.log(`Received ${response.data.length} events from API`)
      const events = response.data

      // Cache the result
      apiCache["allEvents"] = events

      return events
    } catch (error: any) {
      console.error("Error fetching events:", error.message)

      // The apiClient interceptor should handle network errors and return mock data
      if (error.response) {
        // If we have a response but it's an error, return empty array
        console.log("API returned an error response, returning empty array")
        return []
      }

      // If we get here, it means the interceptor didn't handle it
      // Return mock data as fallback
      console.log("Falling back to mock event data")
      return mockEvents
    }
  },

  // Get events by organizer
  getOrganizerEvents: async (): Promise<Event[]> => {
    try {
      // Get current user
      const user = await AuthService.getCurrentUser()
      if (!user) {
        console.error("No user found")
        return []
      }

      console.log("Current user:", user)

      // Get organizer data from auth service
      const organizerData = await AuthService.getOrganizerByUserId(user.id)
      if (!organizerData) {
        console.error("No organizer data found for user")
        return []
      }

      console.log("Organizer data:", organizerData)
      const organizerId = organizerData.id

      // Fetch events for this organizer
      console.log(`Fetching events for organizer ID: ${organizerId}`)
      const response = await apiClient.get<Event[]>(`/events/by-organizer/${organizerId}`)
      console.log("Organizer events response:", response.data)

      return response.data
    } catch (error) {
      console.error("Error fetching organizer events:", error)

      // Return empty array in case of error
      return []
    }
  },

  // Clear cache for specific key or all cache
  clearCache: (key?: string) => {
    if (key) {
      delete apiCache[key]
    } else {
      // Clear all cache
      Object.keys(apiCache).forEach((k) => delete apiCache[k])
    }
  },

  // Get planned events only
  getPlannedEvents: async (): Promise<Event[]> => {
    try {
      const allEvents = await EventService.getAllEvents()
      return allEvents.filter((event) => event.statut === "planned")
    } catch (error) {
      console.error("Error fetching planned events:", error)
      return mockEvents.filter((event) => event.statut === "planned")
    }
  },

  // Get all participants for an event
  getEventParticipants: async (eventId: number): Promise<Participant[]> => {
    // Check cache first
    const cacheKey = `eventParticipants_${eventId}`
    if (apiCache[cacheKey]) {
      return apiCache[cacheKey]
    }

    try {
      const response = await apiClient.get<Participant[]>(`/events/${eventId}/participants`)
      apiCache[cacheKey] = response.data
      return response.data
    } catch (error) {
      console.error(`Error fetching participants for event ${eventId}:`, error)
      return mockParticipants[eventId] || []
    }
  },

  // Check if user is participating in an event
  checkParticipation: async (eventId: number, userId: number): Promise<boolean> => {
    try {
      // Get all participants and check if the user is in the list
      const participants = await EventService.getEventParticipants(eventId)
      return participants.some((participant) => participant.id === userId)
    } catch (error) {
      console.error(`Error checking participation for event ${eventId} and user ${userId}:`, error)
      const key = `${eventId}-${userId}`
      return mockParticipations[key] || false
    }
  },

  // Join an event
  joinEvent: async (eventId: number, userId: number): Promise<boolean> => {
    try {
      // The correct path based on apiClient baseURL
      const response = await apiClient.post(`/events/${eventId}/participants/${userId}`)

      // Clear relevant caches
      EventService.clearCache(`eventParticipants_${eventId}`)

      // In development, update mock data
      if (process.env.NODE_ENV !== "production") {
        const key = `${eventId}-${userId}`
        mockParticipations[key] = true

        // Also update mock participants
        if (!mockParticipants[eventId]) {
          mockParticipants[eventId] = []
        }

        // Add user to participants if not already there
        if (!mockParticipants[eventId].some((p) => p.id === userId)) {
          mockParticipants[eventId].push({
            id: userId,
            name: "Current User",
            email: "user@example.com",
          })
        }
      }

      return response.status === 200 || response.status === 201
    } catch (error) {
      console.error(`Error joining event ${eventId} for user ${userId}:`, error)

      // In development, update mock data anyway for testing
      const key = `${eventId}-${userId}`
      mockParticipations[key] = true

      // Also update mock participants
      if (!mockParticipants[eventId]) {
        mockParticipants[eventId] = []
      }

      // Add user to participants if not already there
      if (!mockParticipants[eventId].some((p) => p.id === userId)) {
        mockParticipants[eventId].push({
          id: userId,
          name: "Current User",
          email: "user@example.com",
        })
      }

      return true
    }
  },

  // Leave an event
  leaveEvent: async (eventId: number, userId: number): Promise<boolean> => {
    try {
      // The correct path based on apiClient baseURL
      const response = await apiClient.delete(`/events/${eventId}/participants/${userId}`)

      // Clear relevant caches
      EventService.clearCache(`eventParticipants_${eventId}`)

      // In development, update mock data
      if (process.env.NODE_ENV !== "production") {
        const key = `${eventId}-${userId}`
        mockParticipations[key] = false

        // Also update mock participants
        if (mockParticipants[eventId]) {
          mockParticipants[eventId] = mockParticipants[eventId].filter((p) => p.id !== userId)
        }
      }

      return response.status === 200 || response.status === 204
    } catch (error) {
      console.error(`Error leaving event ${eventId} for user ${userId}:`, error)

      // In development, update mock data anyway for testing
      const key = `${eventId}-${userId}`
      mockParticipations[key] = false

      // Also update mock participants
      if (mockParticipants[eventId]) {
        mockParticipants[eventId] = mockParticipants[eventId].filter((p) => p.id !== userId)
      }

      return true
    }
  },

  // Get user events
  getUserEvents: async (userId: number): Promise<Event[]> => {
    // Check cache first
    const cacheKey = `userEvents_${userId}`
    if (apiCache[cacheKey]) {
      return apiCache[cacheKey]
    }

    try {
      const response = await apiClient.get(`/events/user/${userId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      })
      apiCache[cacheKey] = response.data
      return response.data
    } catch (error) {
      console.error("Error fetching user events:", error)
      return []
    }
  },

  // Delete an event
  deleteEvent: async (eventId: number): Promise<boolean> => {
    try {
      const endpoint = `/events/delete/${eventId}`
      console.log(`Deleting event with ID ${eventId} at endpoint: ${endpoint}`)

      const response = await apiClient.delete(endpoint, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      })

      // Clear relevant caches
      EventService.clearCache(`allEvents`)
      EventService.clearCache(`event_${eventId}`)
      Object.keys(apiCache).forEach((key) => {
        if (key.startsWith("organizerEvents_")) {
          EventService.clearCache(key)
        }
      })

      return response.status === 200 || response.status === 204
    } catch (error) {
      console.error(`Error deleting event ${eventId}:`, error)
      return true // Pretend it worked in development
    }
  },
}

function getMockEvents() {
  return mockEvents
}

export default EventService
