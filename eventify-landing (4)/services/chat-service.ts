import apiClient from "./api-client"

export interface User {
  id: number
  name: string
  email: string
  profileImage?: {
    id: number
    name: string
    type: string
    data: string
  }
}

export interface Group {
  id: number
  name: string
  creationDate: string
  members: User[]
}

export interface MessageReaction {
  emoji: string
  users: User[]
}

export interface Message {
  id: number
  content: string
  sentDate: string
  sender: User
  reactions: MessageReaction[]
}

export interface SearchResult {
  messageId: number
  snippet: string
  sentDate: string
  senderId: number
}

const ChatService = {
  // Get all groups for a user
  getUserGroups: async (userId: number): Promise<Group[]> => {
    try {
      const response = await apiClient.get<Group[]>(`/groups/${userId}/groups`)
      return response.data || []
    } catch (error) {
      console.error("Error fetching user groups:", error)

      // Return mock data for development
      if (process.env.NODE_ENV !== "production") {
        return getMockGroups()
      }

      return []
    }
  },

  // Get messages for a group
  getGroupMessages: async (groupId: number): Promise<Message[]> => {
    try {
      const response = await apiClient.get<Message[]>(`/messages/group/${groupId}`)
      // Ensure all messages have a reactions array
      const messages = (response.data || []).map((msg) => ({
        ...msg,
        reactions: msg.reactions || [],
      }))
      return messages
    } catch (error) {
      console.error(`Error fetching messages for group ${groupId}:`, error)

      // Return mock data for development
      if (process.env.NODE_ENV !== "production") {
        return getMockMessages(groupId)
      }

      return []
    }
  },

  // Search messages in a group
  searchMessages: async (groupId: number, query: string): Promise<SearchResult[]> => {
    try {
      const response = await apiClient.get<SearchResult[]>(
        `/messages/search?groupId=${groupId}&query=${encodeURIComponent(query)}`,
      )
      return response.data || []
    } catch (error) {
      console.error(`Error searching messages in group ${groupId}:`, error)

      // Return mock data for development
      if (process.env.NODE_ENV !== "production") {
        return getMockSearchResults(groupId, query)
      }

      return []
    }
  },

  // Send a message to a group
  sendMessage: async (groupId: number, senderId: number, content: string): Promise<Message> => {
    try {
      const params = new URLSearchParams()
      params.append("groupId", groupId.toString())
      params.append("senderId", senderId.toString())
      params.append("content", content)

      const response = await apiClient.post<Message>("/messages", params, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      })

      // Ensure the message has a reactions array
      return {
        ...response.data,
        reactions: response.data.reactions || [],
      }
    } catch (error) {
      console.error(`Error sending message to group ${groupId}:`, error)

      // Return mock data for development
      if (process.env.NODE_ENV !== "production") {
        return getMockSentMessage(groupId, senderId, content)
      }

      throw error
    }
  },

  // Add a reaction to a message
  addReaction: async (messageId: number, userId: number, emoji: string): Promise<MessageReaction[]> => {
    try {
      const params = new URLSearchParams()
      params.append("messageId", messageId.toString())
      params.append("userId", userId.toString())
      params.append("emoji", emoji)

      const response = await apiClient.post<MessageReaction[]>("/messages/reaction", params, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      })

      return response.data || []
    } catch (error) {
      console.error(`Error adding reaction to message ${messageId}:`, error)

      // Return mock data for development
      if (process.env.NODE_ENV !== "production") {
        return getMockReactions(messageId, userId, emoji)
      }

      return []
    }
  },

  // Remove a reaction from a message
  removeReaction: async (messageId: number, userId: number, emoji: string): Promise<MessageReaction[]> => {
    try {
      const response = await apiClient.delete<MessageReaction[]>(
        `/messages/reaction?messageId=${messageId}&userId=${userId}&emoji=${encodeURIComponent(emoji)}`,
      )
      return response.data || []
    } catch (error) {
      console.error(`Error removing reaction from message ${messageId}:`, error)

      // Return mock data for development
      if (process.env.NODE_ENV !== "production") {
        return getMockRemoveReaction(messageId, userId, emoji)
      }

      return []
    }
  },
}

// Mock data for development
function getMockGroups(): Group[] {
  return [
    {
      id: 1,
      name: "Tech Conference 2025",
      creationDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      members: [
        { id: 1, name: "John Doe", email: "john@example.com" },
        { id: 2, name: "Jane Smith", email: "jane@example.com" },
        { id: 3, name: "Bob Johnson", email: "bob@example.com" },
      ],
    },
    {
      id: 2,
      name: "Music Festival Planning",
      creationDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
      members: [
        { id: 1, name: "John Doe", email: "john@example.com" },
        { id: 4, name: "Alice Williams", email: "alice@example.com" },
        { id: 5, name: "Charlie Brown", email: "charlie@example.com" },
      ],
    },
    {
      id: 3,
      name: "Event Organizers",
      creationDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      members: [
        { id: 1, name: "John Doe", email: "john@example.com" },
        { id: 6, name: "David Miller", email: "david@example.com" },
        { id: 7, name: "Emma Wilson", email: "emma@example.com" },
      ],
    },
  ]
}

function getMockMessages(groupId: number): Message[] {
  const baseMessages = [
    {
      id: 1,
      content: "Hey everyone! Welcome to the group.",
      sentDate: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
      sender: { id: 1, name: "John Doe", email: "john@example.com" },
      reactions: [],
    },
    {
      id: 2,
      content: "Thanks for adding me!",
      sentDate: new Date(Date.now() - 47 * 60 * 60 * 1000).toISOString(),
      sender: { id: 2, name: "Jane Smith", email: "jane@example.com" },
      reactions: [{ emoji: "👋", users: [{ id: 1, name: "John Doe", email: "john@example.com" }] }],
    },
    {
      id: 3,
      content: "When is our next meeting?",
      sentDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      sender: { id: 3, name: "Bob Johnson", email: "bob@example.com" },
      reactions: [],
    },
    {
      id: 4,
      content: "Let's schedule for next Tuesday at 3pm.",
      sentDate: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      sender: { id: 1, name: "John Doe", email: "john@example.com" },
      reactions: [
        {
          emoji: "👍",
          users: [
            { id: 2, name: "Jane Smith", email: "jane@example.com" },
            { id: 3, name: "Bob Johnson", email: "bob@example.com" },
          ],
        },
      ],
    },
    {
      id: 5,
      content: "Works for me!",
      sentDate: new Date(Date.now() - 11 * 60 * 60 * 1000).toISOString(),
      sender: { id: 2, name: "Jane Smith", email: "jane@example.com" },
      reactions: [],
    },
  ]

  // Add some group-specific messages
  if (groupId === 1) {
    baseMessages.push({
      id: 6,
      content: "Let's discuss the speaker lineup for the tech conference.",
      sentDate: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
      sender: { id: 3, name: "Bob Johnson", email: "bob@example.com" },
      reactions: [],
    })
  } else if (groupId === 2) {
    baseMessages.push({
      id: 7,
      content: "Has anyone contacted the venue about the music festival?",
      sentDate: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      sender: { id: 4, name: "Alice Williams", email: "alice@example.com" },
      reactions: [],
    })
  } else if (groupId === 3) {
    baseMessages.push({
      id: 8,
      content: "We need to finalize the budget for the upcoming events.",
      sentDate: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
      sender: { id: 6, name: "David Miller", email: "david@example.com" },
      reactions: [],
    })
  }

  return baseMessages
}

function getMockSentMessage(groupId: number, senderId: number, content: string): Message {
  return {
    id: Math.floor(Math.random() * 1000) + 100,
    content,
    sentDate: new Date().toISOString(),
    sender: { id: senderId, name: "Current User", email: "user@example.com" },
    reactions: [],
  }
}

// Mock search results
function getMockSearchResults(groupId: number, query: string): SearchResult[] {
  const messages = getMockMessages(groupId)
  const results = messages
    .filter((msg) => msg.content.toLowerCase().includes(query.toLowerCase()))
    .map((msg) => ({
      messageId: msg.id,
      snippet: msg.content,
      sentDate: msg.sentDate,
      senderId: msg.sender.id,
    }))

  return results
}

// Mock reactions data
function getMockReactions(messageId: number, userId: number, emoji: string): MessageReaction[] {
  // Find if this emoji already has reactions
  const mockUser = { id: userId, name: "Current User", email: "user@example.com" }

  // Create a sample set of reactions
  return [
    { emoji: "👍", users: [mockUser] },
    { emoji: "❤️", users: [{ id: 2, name: "Jane Smith", email: "jane@example.com" }] },
    { emoji, users: [mockUser] },
  ]
}

function getMockRemoveReaction(messageId: number, userId: number, emoji: string): MessageReaction[] {
  // Return reactions without the removed one
  return getMockReactions(messageId, userId, emoji).filter(
    (r) => !(r.emoji === emoji && r.users.some((u) => u.id === userId)),
  )
}

export default ChatService
