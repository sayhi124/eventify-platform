"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { OrganizerEventCard } from "@/components/organizer-event-card"
import DashboardNavbar from "@/components/dashboard-navbar"
import AuthService from "@/services/auth-service"
import EventService from "@/services/event-service"
import PrincipalService from "@/services/principal-service"
import type { OrganizerInfo } from "@/services/auth-service"
import type { Organizer } from "@/services/principal-service"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import Image from "next/image"
import axios from "axios"
import {
  CalendarDays,
  Users,
  PlusCircle,
  Calendar,
  MessageSquare,
  BarChart3,
  AlertCircle,
  RefreshCw,
  X,
  Loader2,
  UserPlus,
  UserCheck,
  Shield,
  Check,
  XIcon,
  ChevronLeft,
  ChevronRight,
  Trash2,
  MapPin,
  Clock,
  UserMinus,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import type { Event } from "@/services/event-service"
import { formatDistanceToNow } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { OrganizerAssignmentPopup } from "@/components/organizer-assignment-popup"
// Add this import at the top with the other imports
import { ParticipantManagement } from "@/components/participant-management"
import { FeedbackManagement } from "@/components/feedback-management"
import { Card, CardContent } from "@/components/ui/card"

export default function OrganizationPage() {
  // ... keep all existing state variables ...

  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retrying, setRetrying] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [activeTab, setActiveTab] = useState("events")
  const [isInitialized, setIsInitialized] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [organizer, setOrganizer] = useState<OrganizerInfo | null>(null)

  // Community tab state
  const [communitySection, setCommunitySection] = useState<"overview" | "organizers">("overview")
  const [organizersTab, setOrganizersTab] = useState("pending")
  // Add this state to track if participant management is shown
  const [showParticipantManagement, setShowParticipantManagement] = useState(false)
  const [showFeedbackManagement, setShowFeedbackManagement] = useState(false)

  // Pending organizers state
  const [pendingOrganizers, setPendingOrganizers] = useState<Organizer[]>([])
  const [loadingPendingOrganizers, setLoadingPendingOrganizers] = useState(false)
  const [pendingOrganizerError, setPendingOrganizerError] = useState<string | null>(null)
  const [processingPendingOrganizerId, setProcessingPendingOrganizerId] = useState<number | null>(null)
  const [pendingCurrentPage, setPendingCurrentPage] = useState(1)
  const pendingOrganizersPerPage = 5

  // Active organizers state
  const [activeOrganizers, setActiveOrganizers] = useState<Organizer[]>([])
  const [loadingActiveOrganizers, setLoadingActiveOrganizers] = useState(false)
  const [activeOrganizerError, setActiveOrganizerError] = useState<string | null>(null)
  const [processingActiveOrganizerId, setProcessingActiveOrganizerId] = useState<number | null>(null)
  const [activeCurrentPage, setActiveCurrentPage] = useState(1)
  const activeOrganizersPerPage = 5

  // Appointing organizers state
  const [appointingEvents, setAppointingEvents] = useState<Event[]>([])
  const [loadingAppointingEvents, setLoadingAppointingEvents] = useState(false)
  const [appointingEventsError, setAppointingEventsError] = useState<string | null>(null)
  const [approvedOrganizers, setApprovedOrganizers] = useState<Organizer[]>([])
  const [loadingApprovedOrganizers, setLoadingApprovedOrganizers] = useState(false)
  const [eventOrganizers, setEventOrganizers] = useState<Record<number, Organizer[]>>({})
  const [loadingEventOrganizers, setLoadingEventOrganizers] = useState<Record<number, boolean>>({})
  const [processingEventOrganizer, setProcessingEventOrganizer] = useState<{
    eventId: number | null
    organizerId: number | null
  }>({ eventId: null, organizerId: null })

  // Add these new state variables for appointing organizers section
  const [expandedAppointingEvents, setExpandedAppointingEvents] = useState<Record<number, boolean>>({})
  const [appointingSearchTerm, setAppointingSearchTerm] = useState("")

  // State for the organizer assignment popup
  const [assignPopupState, setAssignPopupState] = useState<{
    isOpen: boolean
    eventId: number | null
    eventTitle: string
  }>({
    isOpen: false,
    eventId: null,
    eventTitle: "",
  })

  // Form data for event creation
  const [formData, setFormData] = useState({
    titre: "",
    date: "",
    lieu: "",
    description: "",
    statut: "planned",
  })
  const [formError, setFormError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Use a ref to track if events have been fetched
  const eventsFetchedRef = useRef(false)

  const router = useRouter()
  const { toast } = useToast()

  // Check authentication and get user info - only run once
  useEffect(() => {
    if (isInitialized) return

    const checkAuth = async () => {
      try {
        if (!AuthService.isAuthenticated()) {
          toast({
            title: "Authentication Required",
            description: "Please log in to access this page.",
            variant: "destructive",
          })
          router.push("/")
          return
        }

        const user = await AuthService.getCurrentUser()
        if (user) {
          setCurrentUser(user)

          // Check if user is a principal
          const isPrincipal = AuthService.hasRole(user, "PRINCIPAL")
          if (!isPrincipal) {
            toast({
              title: "Access Denied",
              description: "You don't have permission to access this page.",
              variant: "destructive",
            })
            router.push("/dashboard")
            return
          }

          // Get organizer data
          if (user?.id) {
            const organizerData = await AuthService.getOrganizerByUserId(user.id)
            if (organizerData) {
              setOrganizer(organizerData)
            } else {
              setError("Could not retrieve organizer information. Please try again later.")
            }
          }

          // Set initialized to true after successful auth check
          setIsInitialized(true)
        } else {
          AuthService.logout()
          router.push("/")
        }
      } catch (error) {
        console.error("Error getting user data:", error)
        toast({
          title: "Authentication Error",
          description: "Failed to verify your credentials. Please log in again.",
          variant: "destructive",
        })
        AuthService.logout()
        router.push("/")
      }
    }

    checkAuth()
  }, [router, toast, isInitialized])

  // Fetch events for the organizer - separate effect with proper dependency tracking
  useEffect(() => {
    // Only fetch if we have a user and haven't fetched events yet
    if (currentUser?.id && !eventsFetchedRef.current && isInitialized) {
      fetchEvents(currentUser.id)
    }

    // Cleanup function
    return () => {
      // No cleanup needed
    }
  }, [currentUser, isInitialized])

  // Fetch pending organizers when the tab is selected and we have organizer data
  useEffect(() => {
    if (communitySection === "organizers" && organizersTab === "pending" && organizer?.organizationName) {
      fetchPendingOrganizers(organizer.organizationName)
    }
  }, [communitySection, organizersTab, organizer?.organizationName])

  // Fetch active organizers when the tab is selected and we have organizer data
  useEffect(() => {
    if (communitySection === "organizers" && organizersTab === "active" && organizer?.organizationName) {
      fetchActiveOrganizers(organizer.organizationName)
    }
  }, [communitySection, organizersTab, organizer?.organizationName])

  // Fetch events and approved organizers for appointing tab
  useEffect(() => {
    if (communitySection === "organizers" && organizersTab === "appointing" && organizer?.organizationName) {
      fetchAppointingEvents()
      fetchApprovedOrganizers(organizer.organizationName)
    }
  }, [communitySection, organizersTab, organizer?.organizationName])

  // Fetch events for the organizer
  const fetchEvents = async (userId: number) => {
    // Set the ref to true to prevent duplicate fetches
    eventsFetchedRef.current = true

    setLoading(true)
    setError(null)

    try {
      console.log(`Fetching events for organizer ID: ${userId}`)
      const organizerEvents = await EventService.getOrganizerEvents(userId)
      console.log(`Fetched ${organizerEvents.length} events successfully`)

      // Check if the list is empty
      if (organizerEvents.length === 0) {
        console.log("No events found for this organizer")
        // We'll set events to empty array and let the UI handle this case
      }

      setEvents(organizerEvents)
    } catch (error: any) {
      console.error("Error fetching organizer events:", error)
      setError(`Failed to load events: ${error.message || "Unknown error"}`)
      toast({
        title: "Error Loading Events",
        description: `There was a problem loading your events. ${error.message || "Please try again later."}`,
        variant: "destructive",
      })

      // In development, use mock data
      if (process.env.NODE_ENV !== "production") {
        setEvents([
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
            titre: "Food & Wine Expo",
            date: "2025-05-10",
            lieu: "Downtown Convention Hall",
            description: "Explore culinary delights and wine tastings from renowned chefs and vintners.",
            statut: "upcoming",
            participantsCount: 89,
          },
        ])
      }
    } finally {
      setLoading(false)
      setRetrying(false)
    }
  }

  // Fetch events for appointing organizers tab
  const fetchAppointingEvents = async () => {
    setLoadingAppointingEvents(true)
    setAppointingEventsError(null)

    try {
      // Use the same method as the events tab
      const organizerEvents = await EventService.getOrganizerEvents()
      setAppointingEvents(organizerEvents)

      // Initialize expanded state for all events
      const initialExpandedState: Record<number, boolean> = {}
      organizerEvents.forEach((event) => {
        initialExpandedState[event.id] = false
      })
      setExpandedAppointingEvents(initialExpandedState)

      // Fetch organizers for each event
      organizerEvents.forEach((event) => {
        fetchEventOrganizers(event.id)
      })
    } catch (error: any) {
      console.error("Error fetching events for appointing:", error)
      setAppointingEventsError(`Failed to load events: ${error.message || "Unknown error"}`)

      // In development, use mock data
      if (process.env.NODE_ENV !== "production") {
        const mockEvents = [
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
            titre: "Food & Wine Expo",
            date: "2025-05-10",
            lieu: "Downtown Convention Hall",
            description: "Explore culinary delights and wine tastings from renowned chefs and vintners.",
            statut: "upcoming",
            participantsCount: 89,
          },
        ]
        setAppointingEvents(mockEvents)

        // Initialize expanded state for mock events
        const initialExpandedState: Record<number, boolean> = {}
        mockEvents.forEach((event) => {
          initialExpandedState[event.id] = false
        })
        setExpandedAppointingEvents(initialExpandedState)

        // Set mock organizers for each event
        const mockEventOrganizers: Record<number, Organizer[]> = {
          1: [
            {
              id: 10,
              user_email: "robert.wilson@example.com",
              user_name: "Robert Wilson",
              user_profileImage: null,
              organizationName: "Eventify",
              phoneNumber: "555-111-2222",
              primary: false,
            },
            {
              id: 11,
              user_email: "lisa.anderson@example.com",
              user_name: "Lisa Anderson",
              user_profileImage: null,
              organizationName: "Eventify",
              phoneNumber: "555-333-4444",
              primary: false,
            },
          ],
          2: [
            {
              id: 12,
              user_email: "mark.taylor@example.com",
              user_name: "Mark Taylor",
              user_profileImage: null,
              organizationName: "Eventify",
              phoneNumber: "555-555-6666",
              primary: false,
            },
          ],
          3: [],
        }
        setEventOrganizers(mockEventOrganizers)
      }
    } finally {
      setLoadingAppointingEvents(false)
    }
  }

  // Toggle event expansion to show/hide organizers
  const toggleEventExpansion = (eventId: number) => {
    setExpandedAppointingEvents((prev) => ({
      ...prev,
      [eventId]: !prev[eventId],
    }))
  }

  // Fetch organizers for a specific event
  const fetchEventOrganizers = async (eventId: number) => {
    setLoadingEventOrganizers((prev) => ({ ...prev, [eventId]: true }))

    try {
      const organizers = await PrincipalService.getEventOrganizers(eventId)
      setEventOrganizers((prev) => ({ ...prev, [eventId]: organizers }))
    } catch (error) {
      console.error(`Error fetching organizers for event ${eventId}:`, error)
      // Keep the existing organizers if there's an error
    } finally {
      setLoadingEventOrganizers((prev) => ({ ...prev, [eventId]: false }))
    }
  }

  // Fetch approved organizers
  const fetchApprovedOrganizers = async (organizationName: string) => {
    setLoadingApprovedOrganizers(true)

    try {
      const organizers = await PrincipalService.getApprovedOrganizers(organizationName)
      setApprovedOrganizers(organizers)
    } catch (error) {
      console.error("Error fetching approved organizers:", error)

      // In development, use mock data
      if (process.env.NODE_ENV !== "production") {
        setApprovedOrganizers([
          {
            id: 10,
            user_email: "robert.wilson@example.com",
            user_name: "Robert Wilson",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-111-2222",
            primary: false,
          },
          {
            id: 11,
            user_email: "lisa.anderson@example.com",
            user_name: "Lisa Anderson",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-333-4444",
            primary: false,
          },
          {
            id: 12,
            user_email: "mark.taylor@example.com",
            user_name: "Mark Taylor",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-555-6666",
            primary: false,
          },
          {
            id: 13,
            user_email: "jennifer.brown@example.com",
            user_name: "Jennifer Brown",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-777-8888",
            primary: false,
          },
        ])
      }
    } finally {
      setLoadingApprovedOrganizers(false)
    }
  }

  // Open the assign organizer popup
  const openAssignPopup = (eventId: number, eventTitle: string) => {
    setAssignPopupState({
      isOpen: true,
      eventId,
      eventTitle,
    })
  }

  // Close the assign organizer popup
  const closeAssignPopup = () => {
    setAssignPopupState({
      isOpen: false,
      eventId: null,
      eventTitle: "",
    })
  }

  // Add organizer to event
  const addOrganizerToEvent = async (eventId: number, organizerId: number) => {
    setProcessingEventOrganizer({ eventId, organizerId })

    try {
      console.log(`Attempting to add organizer ${organizerId} to event ${eventId}`)
      const result = await PrincipalService.addOrganizerToEvent(eventId, organizerId)

      if (result) {
        console.log(`Successfully added organizer to event, updating UI`)

        // Find the organizer in the approvedOrganizers list
        const organizer = approvedOrganizers.find((org) => org.id === organizerId)

        if (organizer) {
          // Update the eventOrganizers state to include the newly added organizer
          setEventOrganizers((prev) => {
            const updatedOrganizers = [...(prev[eventId] || []), organizer]
            return {
              ...prev,
              [eventId]: updatedOrganizers,
            }
          })

          toast({
            title: "Organizer Added",
            description: "The organizer has been added to the event successfully.",
          })

          // Close the popup
          closeAssignPopup()
        }
      } else {
        // Handle the case where the API call returned null
        console.error("API call succeeded but returned null result")
        toast({
          title: "Warning",
          description: "The operation may not have completed successfully. Please check the event organizers.",
          variant: "destructive",
        })

        // Refresh the event organizers to be sure
        fetchEventOrganizers(eventId)
      }
    } catch (error: any) {
      console.error(`Error adding organizer ${organizerId} to event ${eventId}:`, error)
      toast({
        title: "Error",
        description: `Failed to add organizer to event: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })

      // Refresh the event organizers to be sure
      fetchEventOrganizers(eventId)
    } finally {
      setProcessingEventOrganizer({ eventId: null, organizerId: null })
    }
  }

  // Remove organizer from event
  const removeOrganizerFromEvent = async (eventId: number, organizerId: number) => {
    setProcessingEventOrganizer({ eventId, organizerId })

    try {
      await PrincipalService.removeOrganizerFromEvent(eventId, organizerId)

      // Update the event organizers list
      setEventOrganizers((prev) => ({
        ...prev,
        [eventId]: prev[eventId]?.filter((org) => org.id !== organizerId) || [],
      }))

      toast({
        title: "Organizer Removed",
        description: "The organizer has been removed from the event successfully.",
      })
    } catch (error: any) {
      console.error(`Error removing organizer ${organizerId} from event ${eventId}:`, error)
      toast({
        title: "Error",
        description: `Failed to remove organizer from event: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setProcessingEventOrganizer({ eventId: null, organizerId: null })
    }
  }

  // Fetch pending organizers
  const fetchPendingOrganizers = async (organizationName: string) => {
    setLoadingPendingOrganizers(true)
    setPendingOrganizerError(null)

    try {
      const result = await PrincipalService.getPendingOrganizers(organizationName)
      setPendingOrganizers(result)
    } catch (error: any) {
      console.error("Error fetching pending organizers:", error)
      setPendingOrganizerError(`Failed to load pending organizers: ${error.message || "Unknown error"}`)
      toast({
        title: "Error Loading Organizers",
        description: `There was a problem loading pending organizers. ${error.message || "Please try again later."}`,
        variant: "destructive",
      })

      // In development, use mock data
      if (process.env.NODE_ENV !== "production") {
        setPendingOrganizers([
          {
            id: 1,
            user_email: "john.doe@example.com",
            user_name: "John Doe",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "123-456-7890",
            primary: false,
          },
          {
            id: 2,
            user_email: "jane.smith@example.com",
            user_name: "Jane Smith",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "987-654-3210",
            primary: false,
          },
          {
            id: 3,
            user_email: "alex.johnson@example.com",
            user_name: "Alex Johnson",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-123-4567",
            primary: false,
          },
        ])
      }
    } finally {
      setLoadingPendingOrganizers(false)
    }
  }

  // Fetch active organizers
  const fetchActiveOrganizers = async (organizationName: string) => {
    setLoadingActiveOrganizers(true)
    setActiveOrganizerError(null)

    try {
      const result = await PrincipalService.getNonPrimaryOrganizers(organizationName)
      setActiveOrganizers(result)
    } catch (error: any) {
      console.error("Error fetching active organizers:", error)
      setActiveOrganizerError(`Failed to load active organizers: ${error.message || "Unknown error"}`)
      toast({
        title: "Error Loading Organizers",
        description: `There was a problem loading active organizers. ${error.message || "Please try again later."}`,
        variant: "destructive",
      })

      // In development, use mock data
      if (process.env.NODE_ENV !== "production") {
        setActiveOrganizers([
          {
            id: 10,
            user_email: "robert.wilson@example.com",
            user_name: "Robert Wilson",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-111-2222",
            primary: false,
          },
          {
            id: 11,
            user_email: "lisa.anderson@example.com",
            user_name: "Lisa Anderson",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-333-4444",
            primary: false,
          },
          {
            id: 12,
            user_email: "mark.taylor@example.com",
            user_name: "Mark Taylor",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-555-6666",
            primary: false,
          },
          {
            id: 13,
            user_email: "jennifer.brown@example.com",
            user_name: "Jennifer Brown",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-777-8888",
            primary: false,
          },
          {
            id: 14,
            user_email: "david.miller@example.com",
            user_name: "David Miller",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-999-0000",
            primary: false,
          },
          {
            id: 15,
            user_email: "sarah.jones@example.com",
            user_name: "Sarah Jones",
            user_profileImage: null,
            organizationName: "Eventify",
            phoneNumber: "555-222-3333",
            primary: false,
          },
        ])
      }
    } finally {
      setLoadingActiveOrganizers(false)
    }
  }

  // Approve organizer
  const approveOrganizer = async (organizerId: number) => {
    if (!organizer?.id) {
      toast({
        title: "Error",
        description: "Principal organizer information not found",
        variant: "destructive",
      })
      return
    }

    setProcessingPendingOrganizerId(organizerId)

    try {
      await PrincipalService.approveOrganizer(organizer.id, organizerId)

      // Remove from pending list
      setPendingOrganizers(pendingOrganizers.filter((org) => org.id !== organizerId))

      toast({
        title: "Organizer Approved",
        description: "The organizer has been approved successfully.",
      })
    } catch (error: any) {
      console.error("Error approving organizer:", error)
      toast({
        title: "Error",
        description: `Failed to approve organizer: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setProcessingPendingOrganizerId(null)
    }
  }

  // Reject pending organizer
  const rejectPendingOrganizer = async (organizerId: number) => {
    if (!organizer?.id) {
      toast({
        title: "Error",
        description: "Principal organizer information not found",
        variant: "destructive",
      })
      return
    }

    setProcessingPendingOrganizerId(organizerId)

    try {
      await PrincipalService.rejectOrganizer(organizer.id, organizerId)

      // Remove from pending list
      setPendingOrganizers(pendingOrganizers.filter((org) => org.id !== organizerId))

      toast({
        title: "Organizer Rejected",
        description: "The organizer has been rejected.",
      })
    } catch (error: any) {
      console.error("Error rejecting organizer:", error)
      toast({
        title: "Error",
        description: `Failed to reject organizer: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setProcessingPendingOrganizerId(null)
    }
  }

  // Delete active organizer
  const deleteActiveOrganizer = async (organizerId: number) => {
    if (!organizer?.id) {
      toast({
        title: "Error",
        description: "Principal organizer information not found",
        variant: "destructive",
      })
      return
    }

    setProcessingActiveOrganizerId(organizerId)

    try {
      await PrincipalService.rejectOrganizer(organizer.id, organizerId)

      // Remove from active list
      setActiveOrganizers(activeOrganizers.filter((org) => org.id !== organizerId))

      toast({
        title: "Organizer Removed",
        description: "The organizer has been removed successfully.",
      })
    } catch (error: any) {
      console.error("Error removing organizer:", error)
      toast({
        title: "Error",
        description: `Failed to remove organizer: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setProcessingActiveOrganizerId(null)
    }
  }

  // Handle retry - reset the ref to allow fetching again
  const handleRetry = () => {
    if (!currentUser) return

    eventsFetchedRef.current = false
    setRetrying(true)
    fetchEvents(currentUser.id)
  }

  // Handle event deletion
  const handleEventDelete = (eventId: number) => {
    setEvents(events.filter((event) => event.id !== eventId))
  }

  // Form change handler
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  // Handle select changes
  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      statut: value,
    }))
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      titre: "",
      date: "",
      lieu: "",
      description: "",
      statut: "planned",
    })
    setFormError("")
  }

  // Open modal
  const openCreateModal = () => {
    resetForm()
    setShowCreateModal(true)
  }

  // Close modal
  const closeCreateModal = () => {
    setShowCreateModal(false)
    resetForm()
  }

  // Show organizers management
  const showOrganizersManagement = () => {
    setCommunitySection("organizers")
    setShowParticipantManagement(false)
    setShowFeedbackManagement(false)
  }

  // Show community overview
  const showCommunityOverview = () => {
    setCommunitySection("overview")
    setShowParticipantManagement(false)
    setShowFeedbackManagement(false)
  }

  // Pagination controls for pending organizers
  const indexOfLastPendingOrganizer = pendingCurrentPage * pendingOrganizersPerPage
  const indexOfFirstPendingOrganizer = indexOfLastPendingOrganizer - pendingOrganizersPerPage
  const currentPendingOrganizers = pendingOrganizers.slice(indexOfFirstPendingOrganizer, indexOfLastPendingOrganizer)
  const totalPendingPages = Math.ceil(pendingOrganizers.length / pendingOrganizersPerPage)

  const nextPendingPage = () => {
    if (pendingCurrentPage < totalPendingPages) {
      setPendingCurrentPage(pendingCurrentPage + 1)
    }
  }

  const prevPendingPage = () => {
    if (pendingCurrentPage > 1) {
      setPendingCurrentPage(pendingCurrentPage - 1)
    }
  }

  // Pagination controls for active organizers
  const indexOfLastActiveOrganizer = activeCurrentPage * activeOrganizersPerPage
  const indexOfFirstActiveOrganizer = indexOfLastActiveOrganizer - activeOrganizersPerPage
  const currentActiveOrganizers = activeOrganizers.slice(indexOfFirstActiveOrganizer, indexOfLastActiveOrganizer)
  const totalActivePages = Math.ceil(activeOrganizers.length / activeOrganizersPerPage)

  const nextActivePage = () => {
    if (activeCurrentPage < totalActivePages) {
      setActiveCurrentPage(activeCurrentPage + 1)
    }
  }

  const prevActivePage = () => {
    if (activeCurrentPage > 1) {
      setActiveCurrentPage(activeCurrentPage - 1)
    }
  }

  // Submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setFormError("")

    if (!organizer?.id) {
      setFormError("Organizer information not found")
      setIsSubmitting(false)
      return
    }

    try {
      // Format date for API
      const dateObj = new Date(formData.date)
      const formattedData = {
        ...formData,
        date: dateObj.toISOString(),
      }

      console.log("Submitting event data:", formattedData)
      console.log("Principal organizer ID:", organizer.id)

      // API call using axios
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9090"
      const endpoint = `/event/api/events/add?principalOrganizerId=${organizer.id}`
      const fullUrl = `${apiUrl}${endpoint}`

      console.log("Making request to:", fullUrl)

      const token = localStorage.getItem("token")
      const response = await axios({
        method: "POST",
        url: fullUrl,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        data: formattedData,
      })

      console.log("Event created successfully:", response.data)

      // Add the new event to the events list
      const newEvent = response.data
      setEvents((prevEvents) => [newEvent, ...prevEvents])

      // Show success toast
      toast({
        title: "Event Created",
        description: "Your event has been created successfully.",
      })

      // Close modal
      closeCreateModal()

      // Navigate to the event detail page
      router.push(`/events/${response.data.id}`)
    } catch (err: any) {
      console.error("Error creating event:", err)
      // Handle axios error response
      const errorMessage = err.response?.data || err.message
      setFormError(`Failed to create event: ${errorMessage}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Get status counts
  const getStatusCounts = () => {
    const counts = {
      planned: 0,
      ongoing: 0,
      completed: 0,
      cancelled: 0,
      total: events.length,
    }

    events.forEach((event) => {
      const status = event.statut?.toLowerCase() || ""
      if (status in counts) {
        counts[status as keyof typeof counts]++
      }
    })

    return counts
  }

  const statusCounts = getStatusCounts()

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return formatDistanceToNow(date, { addSuffix: true })
    } catch (error) {
      return "Date TBA"
    }
  }

  // Get image URL from event
  const getImageUrl = (event: Event) => {
    if (event.eventImages && event.eventImages.length > 0 && event.eventImages[0].data) {
      return `data:${event.eventImages[0].type};base64,${event.eventImages[0].data}`
    }

    // Use a title-based placeholder if no image
    return `/placeholder.svg?height=300&width=400&query=${encodeURIComponent(event.titre)}`
  }

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "planned":
        return "bg-blue-100 text-blue-800"
      case "upcoming":
        return "bg-purple-100 text-purple-800"
      case "ongoing":
        return "bg-green-100 text-green-800"
      case "completed":
        return "bg-gray-100 text-gray-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-purple-100 text-purple-800"
    }
  }

  // Check if an organizer is already assigned to an event
  const isOrganizerAssigned = (eventId: number, organizerId: number) => {
    return eventOrganizers[eventId]?.some((org) => org.id === organizerId) || false
  }

  // Get available organizers for an event (not already assigned)
  const getAvailableOrganizers = (eventId: number) => {
    return approvedOrganizers.filter((org) => !isOrganizerAssigned(eventId, org.id))
  }

  // Update the renderEventSkeletons function to match the new card style

  const renderEventSkeletons = (count: number) => {
    return Array(count)
      .fill(0)
      .map((_, index) => (
        <div key={index} className="bg-white rounded-xl shadow-md overflow-hidden animate-pulse">
          <div className="relative h-48 bg-gray-200">
            {/* Simulate gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-gray-300 via-transparent to-transparent"></div>
            <div className="absolute top-3 right-3">
              <div className="h-5 w-16 bg-gray-300 rounded-full"></div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <div className="h-5 bg-gray-300 rounded w-3/4"></div>
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center">
              <div className="h-4 w-4 bg-gray-200 rounded-full mr-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            </div>
            <div className="flex items-center">
              <div className="h-4 w-4 bg-gray-200 rounded-full mr-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
            <div className="flex items-center">
              <div className="h-4 w-4 bg-gray-200 rounded-full mr-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            </div>
            <div className="flex justify-between pt-3 border-t border-gray-100">
              <div className="h-8 bg-gray-200 rounded w-2/3"></div>
              <div className="h-8 bg-gray-200 rounded w-1/6"></div>
            </div>
          </div>
        </div>
      ))
  }

  // Render appointing event skeletons
  const renderAppointingEventSkeletons = (count: number) => {
    return Array(count)
      .fill(0)
      .map((_, index) => (
        <div key={index} className="bg-white rounded-lg shadow-sm overflow-hidden animate-pulse">
          <div className="flex flex-col md:flex-row">
            <div className="w-full md:w-1/4 h-40 bg-gray-200 relative">
              {/* Simulate gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-r from-gray-300 to-transparent md:bg-gradient-to-t md:from-gray-300 md:via-transparent md:to-transparent"></div>
              <div className="absolute top-2 right-2">
                <div className="h-5 w-16 bg-gray-300 rounded-full"></div>
              </div>
            </div>
            <div className="flex-1 p-5 space-y-4">
              <div className="flex justify-between">
                <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                <div className="flex space-x-2">
                  <div className="h-8 bg-gray-200 rounded w-24"></div>
                  <div className="h-8 bg-gray-200 rounded w-20"></div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className="flex items-center">
                  <div className="h-4 w-4 bg-gray-200 rounded-full mr-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
                <div className="flex items-center">
                  <div className="h-4 w-4 bg-gray-200 rounded-full mr-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
                <div className="flex items-center">
                  <div className="h-4 w-4 bg-gray-200 rounded-full mr-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))
  }

  // Render organizer skeletons
  const renderOrganizerSkeletons = (count: number) => {
    return Array(count)
      .fill(0)
      .map((_, index) => (
        <div key={index} className="bg-white rounded-lg p-4 border border-gray-200 animate-pulse">
          <div className="flex items-center space-x-4">
            <div className="rounded-full bg-gray-200 h-12 w-12"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
            <div className="flex space-x-2">
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      ))
  }

  // Render error state
  const renderErrorState = () => (
    <div className="bg-white rounded-xl shadow-md p-8 text-center">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <AlertCircle className="h-8 w-8 text-red-600" />
      </div>
      <h3 className="text-xl font-semibold mb-2">Error Loading Events</h3>
      <p className="text-gray-600 mb-6">{error || "Failed to load your events. Please try again."}</p>
      <Button className="bg-purple-600 hover:bg-purple-700" onClick={handleRetry} disabled={retrying}>
        <RefreshCw className={`h-4 w-4 mr-2 ${retrying ? "animate-spin" : ""}`} />
        {retrying ? "Retrying..." : "Retry"}
      </Button>
    </div>
  )

  // Render organizer error state
  const renderOrganizerErrorState = (errorMessage: string | null, retryFunction: () => void) => (
    <div className="bg-white rounded-xl shadow-md p-8 text-center">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <AlertCircle className="h-8 w-8 text-red-600" />
      </div>
      <h3 className="text-xl font-semibold mb-2">Error Loading Organizers</h3>
      <p className="text-gray-600 mb-6">{errorMessage || "Failed to load organizers. Please try again."}</p>
      <Button className="bg-purple-600 hover:bg-purple-700" onClick={retryFunction}>
        <RefreshCw className="h-4 w-4 mr-2" />
        Retry
      </Button>
    </div>
  )

  // Render appointing events error state
  const renderAppointingEventsErrorState = () => (
    <div className="bg-white rounded-xl shadow-md p-8 text-center">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <AlertCircle className="h-8 w-8 text-red-600" />
      </div>
      <h3 className="text-xl font-semibold mb-2">Error Loading Events</h3>
      <p className="text-gray-600 mb-6">{appointingEventsError || "Failed to load events. Please try again."}</p>
      <Button className="bg-purple-600 hover:bg-purple-700" onClick={fetchAppointingEvents}>
        <RefreshCw className="h-4 w-4 mr-2" />
        Retry
      </Button>
    </div>
  )

  // Update the renderAppointingOrganizersContent function
  const renderAppointingOrganizersContent = () => {
    if (loadingAppointingEvents) {
      return <div className="space-y-4">{renderAppointingEventSkeletons(3)}</div>
    }

    if (appointingEventsError) {
      return renderAppointingEventsErrorState()
    }

    if (appointingEvents.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center text-center p-8">
          <Calendar className="h-12 w-12 text-purple-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Events Found</h3>
          <p className="text-gray-500 max-w-md">You haven't created any events yet.</p>
          <Button className="mt-4 bg-purple-600 hover:bg-purple-700" onClick={openCreateModal}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Create Your First Event
          </Button>
        </div>
      )
    }

    // Filter events based on search term
    const filteredEvents = appointingEvents.filter((event) =>
      event.titre.toLowerCase().includes(appointingSearchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-purple-900">Appointing Organizers</h2>
          <div className="relative w-64">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search events..."
              value={appointingSearchTerm}
              onChange={(e) => setAppointingSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        {/* Scrollable events list */}
        <ScrollArea className="h-[calc(100vh-200px)] pr-4">
          <div className="space-y-6 pb-4">
            {filteredEvents.length === 0 ? (
              <div className="bg-white rounded-xl shadow-md p-8 text-center">
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="h-8 w-8 text-yellow-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No Events Found</h3>
                <p className="text-gray-600">No events match your search criteria.</p>
                {appointingSearchTerm && (
                  <Button variant="outline" className="mt-4" onClick={() => setAppointingSearchTerm("")}>
                    Clear Search
                  </Button>
                )}
              </div>
            ) : (
              filteredEvents.map((event) => (
                <Card key={event.id} className="overflow-hidden hover:shadow-md transition-all duration-300 group">
                  <div className="flex flex-col md:flex-row">
                    {/* Event Image with hover effect */}
                    <div className="w-full md:w-1/4 h-40 md:h-auto relative overflow-hidden">
                      <div className="h-full w-full relative">
                        <Image
                          src={getImageUrl(event) || "/placeholder.svg"}
                          alt={event.titre}
                          className="object-cover h-full w-full group-hover:scale-105 transition-transform duration-500"
                          width={300}
                          height={200}
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent md:bg-gradient-to-t md:from-black/60 md:via-black/30 md:to-transparent"></div>

                        {/* Status Badge */}
                        <div className="absolute top-2 right-2">
                          <Badge className={`${getStatusColor(event.statut)}`}>
                            {event.statut?.charAt(0).toUpperCase() + event.statut?.slice(1) || "Upcoming"}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Event Details */}
                    <CardContent className="flex-1 p-5">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{event.titre}</h3>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleEventExpansion(event.id)}
                            className="text-purple-600 border-purple-200 hover:bg-purple-50"
                          >
                            {expandedAppointingEvents[event.id] ? (
                              <>
                                <ChevronUp className="h-4 w-4 mr-2" />
                                Hide Organizers
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-4 w-4 mr-2" />
                                Show Organizers
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-purple-200 text-purple-600 hover:bg-purple-50"
                            onClick={() => openAssignPopup(event.id, event.titre)}
                            disabled={loadingApprovedOrganizers}
                          >
                            {loadingApprovedOrganizers ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <UserPlus className="h-4 w-4 mr-2" />
                            )}
                            Assign
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-600 mb-4">
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-2 text-purple-600 flex-shrink-0" />
                          <span>{formatDate(event.date)}</span>
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-purple-600 flex-shrink-0" />
                          <span className="truncate">{event.lieu}</span>
                        </div>
                        <div className="flex items-center">
                          <Users className="h-4 w-4 mr-2 text-purple-600 flex-shrink-0" />
                          <span>
                            {eventOrganizers[event.id]?.length || 0} organizer
                            {(eventOrganizers[event.id]?.length || 0) !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </div>

                      {/* Organizers Section */}
                      {expandedAppointingEvents[event.id] && (
                        <div className="mt-4 border-t pt-4">
                          <h4 className="text-md font-medium text-gray-800 mb-3">Event Organizers</h4>

                          {loadingEventOrganizers[event.id] ? (
                            <div className="flex justify-center items-center h-20">
                              <Loader2 className="h-5 w-5 animate-spin text-purple-600 mr-2" />
                              <span className="text-gray-600">Loading organizers...</span>
                            </div>
                          ) : !eventOrganizers[event.id] || eventOrganizers[event.id].length === 0 ? (
                            <p className="text-gray-500 text-center py-4">No organizers assigned to this event yet.</p>
                          ) : (
                            <ScrollArea className="h-60 rounded-md border p-2">
                              <div className="space-y-2">
                                {eventOrganizers[event.id]?.map((organizer) => (
                                  <div
                                    key={organizer.id}
                                    className="flex items-center justify-between bg-gray-50 rounded-md p-3"
                                  >
                                    <div className="flex items-center space-x-3">
                                      <Avatar className="h-8 w-8">
                                        <AvatarFallback>
                                          {organizer.user_name.substring(0, 2).toUpperCase()}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div>
                                        <p className="font-medium text-gray-800">{organizer.user_name}</p>
                                        <p className="text-xs text-gray-500">{organizer.user_email}</p>
                                      </div>
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-red-600 border-red-200 hover:bg-red-50"
                                      onClick={() => removeOrganizerFromEvent(event.id, organizer.id)}
                                      disabled={
                                        processingEventOrganizer.eventId === event.id &&
                                        processingEventOrganizer.organizerId === organizer.id
                                      }
                                    >
                                      {processingEventOrganizer.eventId === event.id &&
                                      processingEventOrganizer.organizerId === organizer.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                                      ) : (
                                        <UserMinus className="h-3.5 w-3.5 mr-1" />
                                      )}
                                      Remove
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </div>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </div>
    )
  }

  // Render organizer management content based on active tab
  const renderOrganizerContent = () => {
    switch (organizersTab) {
      case "pending":
        // ... keep existing pending organizers content ...
        return (
          <div className="h-full flex flex-col">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Pending Organizers</h3>

            {loadingPendingOrganizers ? (
              <div className="space-y-4">{renderOrganizerSkeletons(5)}</div>
            ) : pendingOrganizerError ? (
              renderOrganizerErrorState(
                pendingOrganizerError,
                () => organizer?.organizationName && fetchPendingOrganizers(organizer.organizationName),
              )
            ) : pendingOrganizers.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-8">
                <UserPlus className="h-12 w-12 text-purple-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Pending Organizers</h3>
                <p className="text-gray-500 max-w-md">There are no pending organizer applications at this time.</p>
              </div>
            ) : (
              <div className="flex flex-col space-y-4">
                {currentPendingOrganizers.map((organizer) => (
                  <div
                    key={organizer.id}
                    className="bg-white rounded-lg p-4 border border-gray-200 hover:border-purple-300 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={organizer.user_profileImage || undefined} alt={organizer.user_name} />
                        <AvatarFallback>{organizer.user_name.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900">{organizer.user_name}</h4>
                        <p className="text-sm text-gray-500">{organizer.user_email}</p>
                        <p className="text-xs text-gray-400">Phone: {organizer.phoneNumber}</p>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-green-600 text-green-600 hover:bg-green-50"
                          onClick={() => approveOrganizer(organizer.id)}
                          disabled={processingPendingOrganizerId === organizer.id}
                        >
                          {processingPendingOrganizerId === organizer.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                          <span className="ml-1 hidden sm:inline">Approve</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-600 text-red-600 hover:bg-red-50"
                          onClick={() => rejectPendingOrganizer(organizer.id)}
                          disabled={processingPendingOrganizerId === organizer.id}
                        >
                          {processingPendingOrganizerId === organizer.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <XIcon className="h-4 w-4" />
                          )}
                          <span className="ml-1 hidden sm:inline">Reject</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Pagination controls */}
                {totalPendingPages > 1 && (
                  <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                    <div className="text-sm text-gray-500">
                      Showing {indexOfFirstPendingOrganizer + 1}-
                      {Math.min(indexOfLastPendingOrganizer, pendingOrganizers.length)} of {pendingOrganizers.length}
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={prevPendingPage} disabled={pendingCurrentPage === 1}>
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={nextPendingPage}
                        disabled={pendingCurrentPage === totalPendingPages}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      case "active":
        // ... keep existing active organizers content ...
        return (
          <div className="h-full flex flex-col">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Active Organizers</h3>

            {loadingActiveOrganizers ? (
              <div className="space-y-4">{renderOrganizerSkeletons(5)}</div>
            ) : activeOrganizerError ? (
              renderOrganizerErrorState(
                activeOrganizerError,
                () => organizer?.organizationName && fetchActiveOrganizers(organizer.organizationName),
              )
            ) : activeOrganizers.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-8">
                <UserCheck className="h-12 w-12 text-purple-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Organizers</h3>
                <p className="text-gray-500 max-w-md">
                  There are no active organizers in your organization at this time.
                </p>
              </div>
            ) : (
              <div className="flex flex-col space-y-4">
                {currentActiveOrganizers.map((organizer) => (
                  <div
                    key={organizer.id}
                    className="bg-white rounded-lg p-4 border border-gray-200 hover:border-purple-300 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={organizer.user_profileImage || undefined} alt={organizer.user_name} />
                        <AvatarFallback>{organizer.user_name.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900">{organizer.user_name}</h4>
                        <p className="text-sm text-gray-500">{organizer.user_email}</p>
                        <p className="text-xs text-gray-400">Phone: {organizer.phoneNumber}</p>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-600 text-red-600 hover:bg-red-50"
                          onClick={() => deleteActiveOrganizer(organizer.id)}
                          disabled={processingActiveOrganizerId === organizer.id}
                        >
                          {processingActiveOrganizerId === organizer.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                          <span className="ml-1 hidden sm:inline">Remove</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Pagination controls */}
                {totalActivePages > 1 && (
                  <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                    <div className="text-sm text-gray-500">
                      Showing {indexOfFirstActiveOrganizer + 1}-
                      {Math.min(indexOfLastActiveOrganizer, activeOrganizers.length)} of {activeOrganizers.length}
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={prevActivePage} disabled={activeCurrentPage === 1}>
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={nextActivePage}
                        disabled={activeCurrentPage === totalActivePages}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      case "appointing":
        // Use the updated appointing organizers content
        return renderAppointingOrganizersContent()
      default:
        return null
    }
  }

  // Update the renderCommunityContent function to show participant management when clicked
  // Replace the existing renderCommunityContent function with this updated version

  // Render community content based on active section
  const renderCommunityContent = () => {
    if (showParticipantManagement) {
      return (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="flex justify-between items-center p-4 border-b">
            <h2 className="text-xl font-semibold text-purple-900">Participant Management</h2>
            <Button variant="outline" onClick={() => setShowParticipantManagement(false)}>
              Back to Overview
            </Button>
          </div>
          <div className="p-6">
            <ParticipantManagement />
          </div>
        </div>
      )
    }

    if (showFeedbackManagement) {
      return (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="flex justify-between items-center p-4 border-b">
            <h2 className="text-xl font-semibold text-purple-900">Feedback Collection</h2>
            <Button variant="outline" onClick={() => setShowFeedbackManagement(false)}>
              Back to Overview
            </Button>
          </div>
          <div className="p-6">
            <FeedbackManagement />
          </div>
        </div>
      )
    }

    if (communitySection === "organizers") {
      return (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="flex justify-between items-center p-4 border-b">
            <h2 className="text-xl font-semibold text-purple-900">Organizers Management</h2>
            <Button variant="outline" onClick={showCommunityOverview}>
              Back to Overview
            </Button>
          </div>

          <div className="flex flex-col md:flex-row">
            {/* Sidebar */}
            <div className="w-full md:w-64 bg-gray-50 border-r border-gray-200 md:min-h-[500px]">
              <div className="p-4">
                <div
                  className={`flex items-center px-4 py-3 mb-2 rounded cursor-pointer ${
                    organizersTab === "pending"
                      ? "bg-purple-50 text-purple-900 border-l-2 border-l-purple-600"
                      : "hover:bg-gray-100"
                  }`}
                  onClick={() => setOrganizersTab("pending")}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Pending Organizers
                </div>
                <div
                  className={`flex items-center px-4 py-3 mb-2 rounded cursor-pointer ${
                    organizersTab === "active"
                      ? "bg-purple-50 text-purple-900 border-l-2 border-l-purple-600"
                      : "hover:bg-gray-100"
                  }`}
                  onClick={() => setOrganizersTab("active")}
                >
                  <UserCheck className="h-4 w-4 mr-2" />
                  Organizers
                </div>
                <div
                  className={`flex items-center px-4 py-3 rounded cursor-pointer ${
                    organizersTab === "appointing"
                      ? "bg-purple-50 text-purple-900 border-l-2 border-l-purple-600"
                      : "hover:bg-gray-100"
                  }`}
                  onClick={() => setOrganizersTab("appointing")}
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Appointing Organizers
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-6 min-h-[400px]">{renderOrganizerContent()}</div>
          </div>
        </div>
      )
    }

    // Default community overview
    return (
      <div className="bg-white rounded-xl shadow-md p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="h-8 w-8 text-purple-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Community Engagement</h3>
          <p className="text-gray-600">Connect with your event participants and build your community.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <div
            className="border border-gray-200 rounded-lg p-6 hover:border-purple-300 transition-colors cursor-pointer"
            onClick={() => {
              setShowParticipantManagement(true)
              setShowFeedbackManagement(false)
            }}
          >
            <h4 className="text-lg font-semibold mb-3 text-purple-800">Participant Management</h4>
            <p className="text-gray-600 mb-4">View and manage participants for all your events in one place.</p>
            <Button variant="outline" className="w-full border-purple-600 text-purple-600 hover:bg-purple-50">
              View Participants
            </Button>
          </div>

          <div
            className="border border-gray-200 rounded-lg p-6 hover:border-purple-300 transition-colors cursor-pointer"
            onClick={showOrganizersManagement}
          >
            <h4 className="text-lg font-semibold mb-3 text-purple-800">Organizers Management</h4>
            <p className="text-gray-600 mb-4">Build and manage your team of event organizers efficiently.</p>
            <Button variant="outline" className="w-full border-purple-600 text-purple-600 hover:bg-purple-50">
              Manage Organizers
            </Button>
          </div>

          <div
            className="border border-gray-200 rounded-lg p-6 hover:border-purple-300 transition-colors cursor-pointer"
            onClick={() => router.push("/chats")}
          >
            <h4 className="text-lg font-semibold mb-3 text-purple-800">Communication</h4>
            <p className="text-gray-600 mb-4">Send announcements and updates to event participants.</p>
            <Button
              variant="outline"
              className="w-full border-purple-600 text-purple-600 hover:bg-purple-50"
              onClick={(e) => {
                e.stopPropagation() // Prevent triggering the parent onClick
                router.push("/chats")
              }}
            >
              Send Message
            </Button>
          </div>

          <div
            className="border border-gray-200 rounded-lg p-6 hover:border-purple-300 transition-colors cursor-pointer"
            onClick={() => {
              setShowFeedbackManagement(true)
              setShowParticipantManagement(false)
            }}
          >
            <h4 className="text-lg font-semibold mb-3 text-purple-800">Feedback Collection</h4>
            <p className="text-gray-600 mb-4">Collect and review feedback from your event participants.</p>
            <Button variant="outline" className="w-full border-purple-600 text-purple-600 hover:bg-purple-50">
              View Feedback
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Dashboard Navbar */}
      <DashboardNavbar />

      <main className="container mx-auto px-4 py-6">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-purple-900">Organization Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage your events and engage with your community</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-4 border border-purple-100">
            <div className="flex items-center">
              <div className="rounded-full bg-purple-100 p-2 mr-3">
                <CalendarDays className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Events</p>
                <p className="text-xl font-bold text-purple-900">{statusCounts.total}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border border-blue-100">
            <div className="flex items-center">
              <div className="rounded-full bg-blue-100 p-2 mr-3">
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Planned</p>
                <p className="text-xl font-bold text-blue-700">{statusCounts.planned}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border border-green-100">
            <div className="flex items-center">
              <div className="rounded-full bg-green-100 p-2 mr-3">
                <Users className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Ongoing</p>
                <p className="text-xl font-bold text-green-700">{statusCounts.ongoing}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border border-purple-100">
            <div className="flex items-center">
              <div className="rounded-full bg-purple-100 p-2 mr-3">
                <BarChart3 className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Completed</p>
                <p className="text-xl font-bold text-purple-900">{statusCounts.completed}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Create Event Button */}
        <div className="flex justify-end mb-6">
          <Button className="bg-purple-600 hover:bg-purple-700" onClick={openCreateModal}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Create New Event
          </Button>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="events" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="events" className="flex items-center">
              <CalendarDays className="h-4 w-4 mr-2" />
              Events
            </TabsTrigger>
            <TabsTrigger value="community" className="flex items-center">
              <MessageSquare className="h-4 w-4 mr-2" />
              Community
            </TabsTrigger>
          </TabsList>

          {/* Events Tab */}
          <TabsContent value="events" className="space-y-6">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{renderEventSkeletons(6)}</div>
            ) : error ? (
              renderErrorState()
            ) : events.length === 0 ? (
              <div className="bg-white rounded-xl shadow-md p-8 text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CalendarDays className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No events found</h3>
                <p className="text-gray-600 mb-6">You haven't created any events yet.</p>
                <Button className="bg-purple-600 hover:bg-purple-700" onClick={openCreateModal}>
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Create Your First Event
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((event) => (
                  <OrganizerEventCard key={event.id} event={event} onDelete={handleEventDelete} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Community Tab */}
          <TabsContent value="community">{renderCommunityContent()}</TabsContent>
        </Tabs>
      </main>

      {/* Create Event Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-semibold text-purple-900">Create New Event</h2>
              <button
                onClick={closeCreateModal}
                className="text-gray-500 hover:text-gray-700 focus:outline-none"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
                  {formError}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="titre">Title *</Label>
                <Input
                  id="titre"
                  name="titre"
                  value={formData.titre}
                  onChange={handleChange}
                  required
                  placeholder="Event title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Date and Time *</Label>
                <Input
                  type="datetime-local"
                  id="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lieu">Location *</Label>
                <Input
                  id="lieu"
                  name="lieu"
                  value={formData.lieu}
                  onChange={handleChange}
                  required
                  placeholder="Event location"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows={4}
                  placeholder="Event description"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="statut">Status</Label>
                <Select value={formData.statut} onValueChange={handleSelectChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planned">Planned</SelectItem>
                    <SelectItem value="upcoming">Upcoming</SelectItem>
                    <SelectItem value="ongoing">Ongoing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={closeCreateModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="bg-purple-600 hover:bg-purple-700">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Event"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Organizer Assignment Popup */}
      {assignPopupState.eventId && (
        <OrganizerAssignmentPopup
          eventId={assignPopupState.eventId}
          eventTitle={assignPopupState.eventTitle}
          availableOrganizers={getAvailableOrganizers(assignPopupState.eventId)}
          isLoading={loadingApprovedOrganizers}
          isProcessing={processingEventOrganizer.eventId === assignPopupState.eventId}
          processingOrganizerId={processingEventOrganizer.organizerId}
          onAssign={addOrganizerToEvent}
          onClose={closeAssignPopup}
          isOpen={assignPopupState.isOpen}
        />
      )}
    </div>
  )
}
