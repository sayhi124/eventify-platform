import apiClient from "./api-client"

// Types for authentication
export interface AuthRequest {
  email: string
  password: string
}

export interface AuthResponse {
  token: string
}

export interface UserRegistration {
  email: string
  password: string
  name: string
}

export interface SponsorRegistration extends UserRegistration {
  companyName: string
  industry: string
}

export interface OrganizerRegistration extends UserRegistration {
  organizationName: string
  phoneNumber: string
}

export interface DecodedToken {
  sub: string
  role: string
  iat: number
  exp: number
}

export interface Event {
  id: number
  titre: string
  date: string
  lieu: string
  description: string
  eventImages?: {
    id: number
    name: string
    type: string
    data: string
  }[]
}

export interface UserInfo {
  id: number
  email: string
  name: string
  creationDate: string
  role: string
  profileImage: string | null
  authorities: { authority: string }[]
  events: Event[]
}

// Add this interface after the other interfaces
export interface OrganizerInfo {
  id: number
  name: string
  organizationName: string
  phoneNumber: string
  user: {
    id: number
    email: string
    name: string
  }
}

// Add Sponsor interface
export interface SponsorInfo {
  id: number
  user_email: string
  user_name: string
  user_profileImage: string | null
  companyName: string
  industry: string
  website: string | null
  contactPhone: string | null
  logoUrl: string | null
  verified: boolean
}

// Improved JWT decoder function with better error handling
function decodeJwt(token: string): any {
  try {
    // Check if token is null, undefined or empty
    if (!token || typeof token !== "string") {
      console.error("Token is null, undefined, empty, or not a string")
      return null
    }

    // Split the token into header, payload, and signature
    const parts = token.split(".")
    if (parts.length !== 3) {
      console.error("Invalid JWT format: token does not have three parts")
      return null
    }

    // Decode the payload (second part)
    const payload = parts[1]

    // Handle padding for base64url format
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/")
    const paddedBase64 = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=")

    try {
      // First try the safer approach with atob and decodeURIComponent
      const jsonPayload = decodeURIComponent(
        atob(paddedBase64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join(""),
      )
      return JSON.parse(jsonPayload)
    } catch (decodeError) {
      // Fallback to a simpler approach if the first method fails
      console.warn("Advanced decoding failed, trying simpler approach", decodeError)
      try {
        const decoded = atob(paddedBase64)
        return JSON.parse(decoded)
      } catch (simpleDecodeError) {
        console.error("All decoding methods failed", simpleDecodeError)
        return null
      }
    }
  } catch (error) {
    console.error("Error decoding JWT:", error)
    return null
  }
}

// Authentication service
const AuthService = {
  // Expose the decodeToken function for use in components
  decodeToken: (token: string): DecodedToken | null => {
    return decodeJwt(token) as DecodedToken | null
  },

  // Login user
  login: async (credentials: AuthRequest): Promise<string> => {
    try {
      const response = await apiClient.post<AuthResponse>("/auth/login", credentials)
      const token = response.data.token

      // Validate token before storing
      if (!token || typeof token !== "string" || token.split(".").length !== 3) {
        throw new Error("Invalid token received from server")
      }

      localStorage.setItem("token", token)

      // Decode token to check role
      const decodedToken = decodeJwt(token) as DecodedToken
      if (decodedToken && decodedToken.role === "ROLE_ADMIN") {
        // If user is admin, redirect to admin panel
        window.location.href = "/admin/users"
        return token
      }

      // After successful login, fetch and store user data
      await AuthService.fetchAndStoreUserData(token)

      return token
    } catch (error) {
      console.error("Login error:", error)
      throw error
    }
  },

  // Fetch and store user data
  fetchAndStoreUserData: async (token: string): Promise<UserInfo | null> => {
    try {
      const decoded = decodeJwt(token) as DecodedToken
      if (!decoded || !decoded.sub) {
        console.error("Failed to decode token or missing subject")
        return null
      }

      const email = decoded.sub

      // Fetch user data by email
      const response = await apiClient.get<UserInfo>(`/auth/email/${email}`)
      const userData = response.data

      // Store user data in localStorage
      localStorage.setItem("userData", JSON.stringify(userData))

      // Check if user is a sponsor and fetch sponsor data
      if (
        userData.role === "ROLE_SPONSOR" ||
        (userData.authorities && userData.authorities.some((auth) => auth.authority === "ROLE_SPONSOR"))
      ) {
        await AuthService.getSponsorByUserId(userData.id)
      }

      // Check if user is an organizer and fetch organizer data
      if (
        userData.role === "ROLE_ORGANIZER" ||
        userData.role === "ROLE_PRINCIPAL_ORGANIZER" ||
        (userData.authorities &&
          (userData.authorities.some((auth) => auth.authority === "ROLE_ORGANIZER") ||
            userData.authorities.some((auth) => auth.authority === "ROLE_PRINCIPAL_ORGANIZER")))
      ) {
        await AuthService.getOrganizerByUserId(userData.id)
      }

      return userData
    } catch (error) {
      console.error("Error fetching user data:", error)
      return null
    }
  },

  // Register regular user
  registerUser: async (userData: UserRegistration): Promise<any> => {
    try {
      const response = await apiClient.post("/auth/register", userData)
      return response.data
    } catch (error) {
      console.error("User registration error:", error)
      throw error
    }
  },

  // Register sponsor
  registerSponsor: async (sponsorData: SponsorRegistration): Promise<any> => {
    try {
      // Using URLSearchParams as the API expects form data
      const params = new URLSearchParams()
      params.append("email", sponsorData.email)
      params.append("password", sponsorData.password)
      params.append("name", sponsorData.name)
      params.append("companyName", sponsorData.companyName)
      params.append("industry", sponsorData.industry)

      const response = await apiClient.post("/sponsors/register", params, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      })
      return response.data
    } catch (error) {
      console.error("Sponsor registration error:", error)
      throw error
    }
  },

  // Register principal organizer
  registerPrincipalOrganizer: async (organizerData: OrganizerRegistration): Promise<any> => {
    try {
      // Using URLSearchParams as the API expects form data
      const params = new URLSearchParams()
      params.append("email", organizerData.email)
      params.append("password", organizerData.password)
      params.append("name", organizerData.name)
      params.append("organizationName", organizerData.organizationName)
      params.append("phoneNumber", organizerData.phoneNumber)

      const response = await apiClient.post("/organizers/register-principal", params, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      })
      return response.data
    } catch (error) {
      console.error("Principal organizer registration error:", error)
      throw error
    }
  },

  // Register co-organizer
  registerCoOrganizer: async (organizerData: OrganizerRegistration): Promise<any> => {
    try {
      // Using URLSearchParams as the API expects form data
      const params = new URLSearchParams()
      params.append("email", organizerData.email)
      params.append("password", organizerData.password)
      params.append("name", organizerData.name)
      params.append("organizationName", organizerData.organizationName)
      params.append("phoneNumber", organizerData.phoneNumber)

      const response = await apiClient.post("/organizers/register-co-organizer", params, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      })
      return response.data
    } catch (error) {
      console.error("Co-organizer registration error:", error)
      throw error
    }
  },

  // Logout user
  logout: (): void => {
    localStorage.removeItem("token")
    localStorage.removeItem("userData")
    localStorage.removeItem("organizerData") // Clear organizer data
    localStorage.removeItem("sponsorData") // Clear sponsor data
  },

  // Check if user is authenticated
  isAuthenticated: (): boolean => {
    try {
      const token = localStorage.getItem("token")

      // If no token exists, user is not authenticated
      if (!token || typeof token !== "string") {
        return false
      }

      // Basic format check before attempting to decode
      if (token.split(".").length !== 3) {
        console.error("Token format is invalid")
        // Remove invalid token
        localStorage.removeItem("token")
        return false
      }

      const decoded = decodeJwt(token) as DecodedToken
      // If decoding failed, return false
      if (!decoded) {
        // Remove invalid token
        localStorage.removeItem("token")
        return false
      }

      // Check if token is expired
      const currentTime = Date.now() / 1000
      const isValid = decoded.exp > currentTime

      // If token is expired, clean up localStorage
      if (!isValid) {
        localStorage.removeItem("token")
        localStorage.removeItem("userData")
        localStorage.removeItem("organizerData")
        localStorage.removeItem("sponsorData")
      }

      // If user is admin, ensure they're redirected to admin panel
      if (isValid && decoded.role === "ROLE_ADMIN" && window.location.pathname.startsWith("/admin") === false) {
        window.location.href = "/admin/users"
      }

      return isValid
    } catch (error) {
      console.error("Error checking authentication:", error)
      // Clean up potentially corrupted data
      localStorage.removeItem("token")
      localStorage.removeItem("userData")
      localStorage.removeItem("organizerData")
      localStorage.removeItem("sponsorData")
      return false
    }
  },

  // Get current user info
  getCurrentUser: async (): Promise<UserInfo | null> => {
    try {
      // First try to get from localStorage
      const userDataString = localStorage.getItem("userData")
      if (userDataString) {
        try {
          return JSON.parse(userDataString) as UserInfo
        } catch (error) {
          console.error("Error parsing user data:", error)
          localStorage.removeItem("userData")
        }
      }

      // If not in localStorage, try to fetch from API
      const token = localStorage.getItem("token")
      if (!token || typeof token !== "string" || token.split(".").length !== 3) {
        return null
      }

      return await AuthService.fetchAndStoreUserData(token)
    } catch (error) {
      console.error("Error getting current user:", error)
      return null
    }
  },

  // Check if user has a specific role
  hasRole: async (role: string): Promise<boolean> => {
    try {
      // First check token directly
      const token = localStorage.getItem("token")
      if (token) {
        const decodedToken = decodeJwt(token) as DecodedToken
        if (decodedToken && decodedToken.role === role) {
          return true
        }
      }

      // Then check user data
      const user = await AuthService.getCurrentUser()
      if (!user) return false

      // Check in authorities array
      if (user.authorities && Array.isArray(user.authorities)) {
        return user.authorities.some((auth) => auth.authority === role)
      }

      // Fallback to role field
      return user.role === role
    } catch (error) {
      console.error("Error checking user role:", error)
      return false
    }
  },

  // Get sponsor by user ID and store for reuse
  getSponsorByUserId: async (userId: number): Promise<SponsorInfo | null> => {
    try {
      // Check if we already have the data in localStorage
      const storedSponsorData = localStorage.getItem("sponsorData")
      if (storedSponsorData) {
        console.log("Using cached sponsor data")
        return JSON.parse(storedSponsorData)
      }

      console.log(`Fetching sponsor data for user ID: ${userId}`)
      const response = await apiClient.get<SponsorInfo>(`/sponsors/user/${userId}`)
      const sponsorData = response.data

      // Store sponsor data in localStorage for reuse
      localStorage.setItem("sponsorData", JSON.stringify(sponsorData))
      console.log("Sponsor data stored successfully:", sponsorData)

      return sponsorData
    } catch (error) {
      console.error("Error fetching sponsor data:", error)
      return null
    }
  },

  // Get current sponsor info
  getCurrentSponsor: async (): Promise<SponsorInfo | null> => {
    try {
      // First try to get from localStorage
      const sponsorDataString = localStorage.getItem("sponsorData")
      if (sponsorDataString) {
        try {
          return JSON.parse(sponsorDataString) as SponsorInfo
        } catch (error) {
          console.error("Error parsing sponsor data:", error)
          localStorage.removeItem("sponsorData")
        }
      }

      // If not in localStorage, try to fetch from API
      const user = await AuthService.getCurrentUser()
      if (!user) {
        return null
      }

      return await AuthService.getSponsorByUserId(user.id)
    } catch (error) {
      console.error("Error getting current sponsor:", error)
      return null
    }
  },

  // Get organizer by user ID and store for reuse
  getOrganizerByUserId: async (userId: number): Promise<OrganizerInfo | null> => {
    try {
      // Check if we already have the data in localStorage
      const storedOrganizerData = localStorage.getItem("organizerData")
      if (storedOrganizerData) {
        console.log("Using cached organizer data")
        return JSON.parse(storedOrganizerData)
      }

      console.log(`Fetching organizer data for user ID: ${userId}`)
      const response = await apiClient.get<OrganizerInfo>(`/organizers/by-user/${userId}`)
      const organizerData = response.data

      // Store organizer data in localStorage for reuse
      localStorage.setItem("organizerData", JSON.stringify(organizerData))
      console.log("Organizer data stored successfully:", organizerData)

      return organizerData
    } catch (error) {
      console.error("Error fetching organizer data:", error)
      return null
    }
  },

  // Get current organizer info
  getCurrentOrganizer: async (): Promise<OrganizerInfo | null> => {
    try {
      // First try to get from localStorage
      const organizerDataString = localStorage.getItem("organizerData")
      if (organizerDataString) {
        try {
          return JSON.parse(organizerDataString) as OrganizerInfo
        } catch (error) {
          console.error("Error parsing organizer data:", error)
          localStorage.removeItem("organizerData")
        }
      }

      // If not in localStorage, try to fetch from API
      const user = await AuthService.getCurrentUser()
      if (!user) {
        return null
      }

      return await AuthService.getOrganizerByUserId(user.id)
    } catch (error) {
      console.error("Error getting current organizer:", error)
      return null
    }
  },

  // Clear organizer and sponsor data on logout
  clearProfileData: (): void => {
    localStorage.removeItem("organizerData")
    localStorage.removeItem("sponsorData")
  },
}

export default AuthService
