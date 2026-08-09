"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import axios from "axios"
import { Calendar, MapPin, Users, UserPlus, UserMinus, Loader2, Edit, X, ImageIcon, Trash2, Upload } from "lucide-react"
import { isPast, format, parseISO } from "date-fns"
import { useParams, useRouter } from "next/navigation"
import toast, { Toaster } from "react-hot-toast"
import DashboardNavbar from "@/components/dashboard-navbar"
import EventService, { type Event } from "@/services/event-service"
import { PostService } from "@/services/post-service"
import AuthService from "@/services/auth-service"
import { Badge } from "@/components/ui/badge"
import { PostCard } from "@/components/post-card"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import PrincipalService from "@/services/principal-service"
import { ImageCarousel } from "@/components/image-carousel"
import PostCreationForm from "@/components/post-creation-form"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"

// Types for event-related posts
interface EventPost {
  id: number
  title: string
  body: string
  created: string
  user: {
    id: number
    name: string
    email: string
  }
  evenement: Event
  likedByUsers: any[]
  images: any[]
  commensts: any[]
  isLiked?: boolean
  likesCount?: number
}

interface Image {
  id: number
  url: string
  postId: number
}

interface ImageUploadResponse {
  id: number
  data: string | undefined
  postId: number
}

export default function EventDetailPage() {
  const params = useParams()
  const router = useRouter()
  const eventId = Number(params.id)
  const [event, setEvent] = useState<Event | null>(null)
  const [eventPosts, setEventPosts] = useState<EventPost[]>([])
  const [loading, setLoading] = useState(true)
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [organizer, setOrganizer] = useState<any>(null)
  const [randomHeaderImage, setRandomHeaderImage] = useState<string>("")
  const [error, setError] = useState<string | null>(null)
  const [isUserOrganizer, setIsUserOrganizer] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [updatingEvent, setUpdatingEvent] = useState(false)
  const [isPrincipalOrganizer, setIsPrincipalOrganizer] = useState(false)

  const [uploadingImage, setUploadingImage] = useState(false)
  const [showImageUploadModal, setShowImageUploadModal] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form state for editing event
  const [editForm, setEditForm] = useState({
    titre: "",
    description: "",
    lieu: "",
    date: "",
    statut: "",
  })

  // Participation state
  const [isParticipating, setIsParticipating] = useState<boolean>(false)
  const [participationLoading, setParticipationLoading] = useState<boolean>(false)
  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState<boolean>(false)

  // Add these state variables inside the component, near the other state declarations
  const [showEditPostModal, setShowEditPostModal] = useState(false)
  const [currentEditPost, setCurrentEditPost] = useState<EventPost | null>(null)
  const [editPostForm, setEditPostForm] = useState({ title: "", body: "" })
  const [isUpdatingPost, setIsUpdatingPost] = useState(false)
  const [showDeletePostConfirmation, setShowDeletePostConfirmation] = useState(false)
  const [postToDelete, setPostToDelete] = useState<number | null>(null)

  // Fetch event details
  const fetchEventDetails = async (eventId: number) => {
    setLoading(true)
    setError(null)

    try {
      console.log(`Page: Fetching event with ID: ${eventId}`)
      const foundEvent = await EventService.getEventById(eventId)

      if (foundEvent) {
        console.log("Page: Event fetched successfully:", foundEvent)
        setEvent(foundEvent)

        // Initialize edit form with current event data
        setEditForm({
          titre: foundEvent.titre || "",
          description: foundEvent.description || "",
          lieu: foundEvent.lieu || "",
          date: foundEvent.date || "",
          statut: foundEvent.statut || "planned",
        })

        // Set default image if no event images
        if (!foundEvent.eventImages || foundEvent.eventImages.length === 0) {
          setRandomHeaderImage(`/event-${(eventId % 5) + 1}.jpg`)
        }
      } else {
        throw new Error("Event not found")
      }
    } catch (error: any) {
      console.error("Page: Error fetching event:", error)
      setError(`Failed to load event: ${error.message || "Unknown error"}`)

      // Fallback: try to get from all events
      try {
        console.log("Page: Trying fallback: fetching from all events")
        const allEvents = await EventService.getAllEvents()
        const foundEvent = allEvents.find((e) => e.id === eventId)

        if (foundEvent) {
          console.log("Page: Event found in all events:", foundEvent)
          setEvent(foundEvent)

          // Initialize edit form with current event data
          setEditForm({
            titre: foundEvent.titre || "",
            description: foundEvent.description || "",
            lieu: foundEvent.lieu || "",
            date: foundEvent.date || "",
            statut: foundEvent.statut || "planned",
          })

          // Set default image
          setRandomHeaderImage(`/event-${(eventId % 5) + 1}.jpg`)
        } else {
          throw new Error("Event not found in all events")
        }
      } catch (fallbackError) {
        console.error("Page: Fallback error:", fallbackError)

        // In development, create a mock event
        if (process.env.NODE_ENV !== "production") {
          console.log("Page: Creating mock event for development")
          const mockEvent: Event = {
            id: eventId,
            titre: "Sample Event",
            description: "This is a sample event created for development purposes.",
            date: new Date().toISOString(),
            lieu: "Sample Location",
            statut: "upcoming",
            participantsCount: 0,
          }
          setEvent(mockEvent)
          setRandomHeaderImage(`/event-${(eventId % 5) + 1}.jpg`)

          // Initialize edit form with mock event data
          setEditForm({
            titre: mockEvent.titre || "",
            description: mockEvent.description || "",
            lieu: mockEvent.lieu || "",
            date: mockEvent.date || "",
            statut: mockEvent.statut || "planned",
          })
        }
      }
    } finally {
      setLoading(false)
    }
  }

  // Initialize page
  useEffect(() => {
    console.log("Initializing event page for eventId:", eventId);
    
    const initializePage = async () => {
      console.log("Starting page initialization...");
      
      await fetchEventDetails(eventId)
      console.log("Event details fetched");

      // Get current user
      console.log("Attempting to get current user...");
      try {
        const user = await AuthService.getCurrentUser()
        // Log the complete user response
        console.log("STEP 1 - Complete user response:", user);
        
        if (!user) {
          console.log("No user returned from AuthService.getCurrentUser()");
          return;
        }

        // Log user's events specifically
        console.log("STEP 2 - User's events:", user.events);
        
        // Check participation directly from user's events
        const isParticipant = user.events?.some((event: { id: number }) => {
          console.log("STEP 3 - Comparing event:", {
            eventId: event.id,
            currentEventId: eventId,
            isMatch: event.id === eventId
          });
          return event.id === eventId;
        }) || false;

        console.log("STEP 4 - Participation result:", {
          isParticipant,
          eventId,
          userId: user.id
        });

        // Set the user and participation status
        setCurrentUser(user);
        setIsParticipating(isParticipant);

        // Check if user is an organizer
        const organizerData = await AuthService.getOrganizerByUserId(user.id)
        setOrganizer(organizerData)

        // Fetch posts related to this event
        console.log("Fetching event posts...");
        fetchEventPosts()
      } catch (error) {
        console.error("Error getting current user:", error);
      }
    }

    initializePage()
  }, [eventId])

  // Fetch event posts
  const fetchEventPosts = async () => {
    setIsLoadingPosts(true)
    try {
      const posts = await PostService.getPostsByEvent(eventId)
      // Process posts to add isLiked flag
      const processedPosts = posts.map((post) => ({
        ...post,
        isLiked: post.likedByUsers?.some((user) => user.id === currentUser?.id),
        likesCount: post.likedByUsers?.length || 0,
      }))
      setEventPosts(processedPosts)
    } catch (error) {
      console.error("Error fetching event posts:", error)
      // Mock data for development
      if (process.env.NODE_ENV !== "production" && event) {
        setEventPosts([
          {
            id: 1,
            title: `Updates for ${event.titre}`,
            body: "We're excited to share the latest updates about this event! Stay tuned for more information.",
            created: new Date().toISOString(),
            user: {
              id: 1,
              name: "Event Organizer",
              email: "organizer@example.com",
            },
            evenement: event,
            likedByUsers: [],
            images: [],
            commensts: [],
            isLiked: false,
            likesCount: 0,
          },
        ])
      }
    } finally {
      setIsLoadingPosts(false)
    }
  }

  // Check if user is the organizer when event or organizer changes
  useEffect(() => {
    if (event?.organizer && organizer) {
      const isOrganizer = organizer.id === event.organizer.id
      console.log("Debug - Event organizer check:", {
        organizerId: organizer.id,
        eventOrganizerId: event.organizer.id,
        isMatch: isOrganizer,
        previousIsUserOrganizer: isUserOrganizer,
      })
      setIsUserOrganizer(isOrganizer)
      console.log("Updated isUserOrganizer to:", isOrganizer)
    }
  }, [event, organizer])

  // Modify the random header image part to only show when there are no event images
  useEffect(() => {
    if (event) {
      // Only set random header image if there are no event images
      if (!event.eventImages || event.eventImages.length === 0) {
        setRandomHeaderImage(`/event-${(event.id % 5) + 1}.jpg`)
      }
    }
  }, [event])

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return format(date, "MMMM d, yyyy 'at' h:mm a")
    } catch (error) {
      return "Date TBA"
    }
  }

  // Format date for input field
  const formatDateForInput = (dateString: string) => {
    try {
      const date = parseISO(dateString)
      return format(date, "yyyy-MM-dd'T'HH:mm")
    } catch (error) {
      return ""
    }
  }

  // Check if event date has passed
  const isEventPassed = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return isPast(date)
    } catch (error) {
      return false
    }
  }

  // Handle participation toggle
  const handleParticipationToggle = async () => {
    if (!currentUser) {
      toast.error("Please log in to participate in events")
      return
    }

    if (isParticipating) {
      // Show confirmation dialog before leaving
      setShowLeaveConfirmation(true)
    } else {
      // Join the event
      await joinEvent()
    }
  }

  // Join event
  const joinEvent = async () => {
    if (!currentUser || !event) return

    setParticipationLoading(true)
    try {
      const success = await EventService.joinEvent(eventId, currentUser.id)
      if (success) {
        setIsParticipating(true)
        toast.success(`You are now participating in ${event.titre}`)
      } else {
        // If we get a response but it's not successful
        toast.error("Could not join the event. Please try again later.")
      }
    } catch (error) {
      console.error("Error joining event:", error)
      toast.error("Could not join the event. The server may be unavailable.")
      // Don't change button status on error
    } finally {
      setParticipationLoading(false)
    }
  }

  // Leave event
  const leaveEvent = async () => {
    if (!currentUser || !event) return

    setParticipationLoading(true)
    try {
      const success = await EventService.leaveEvent(eventId, currentUser.id)
      if (success) {
        setIsParticipating(false)
        toast.success(`You have left ${event.titre}`)
      } else {
        // If we get a response but it's not successful
        toast.error("Could not leave the event. Please try again later.")
      }
    } catch (error) {
      console.error("Error leaving event:", error)
      toast.error("Could not leave the event. The server may be unavailable.")
      // Don't change button status on error
    } finally {
      setParticipationLoading(false)
      setShowLeaveConfirmation(false)
    }
  }

  // Handle like action
  const handleLike = async (postId: number) => {
    if (!currentUser) {
      toast.error("Please log in to like posts")
      return
    }

    try {
      const post = eventPosts.find((p) => p.id === postId)
      if (!post) return

      if (post.isLiked) {
        // Unlike post
        await PostService.unlikePost(postId, currentUser.id)

        // Update state
        setEventPosts(
          eventPosts.map((p) => {
            if (p.id === postId) {
              return {
                ...p,
                likedByUsers: p.likedByUsers.filter((user) => user.id !== currentUser.id),
                isLiked: false,
                likesCount: Math.max(0, (p.likesCount || 0) - 1),
              }
            }
            return p
          }),
        )

        toast.success("You've removed your like from this post")
      } else {
        // Like post
        await PostService.likePost(postId, currentUser.id)

        // Update state
        setEventPosts(
          eventPosts.map((p) => {
            if (p.id === postId) {
              return {
                ...p,
                likedByUsers: [
                  ...(p.likedByUsers || []),
                  {
                    id: currentUser.id,
                    name: currentUser.name,
                    email: currentUser.email,
                  },
                ],
                isLiked: true,
                likesCount: (p.likesCount || 0) + 1,
              }
            }
            return p
          }),
        )

        toast.success("You've liked this post")
      }
    } catch (error) {
      console.error("Error toggling like:", error)

      // For development, update the UI without API
      if (process.env.NODE_ENV !== "production") {
        setEventPosts(
          eventPosts.map((post) => {
            if (post.id === postId) {
              const newIsLiked = !post.isLiked
              return {
                ...post,
                isLiked: newIsLiked,
                likesCount: newIsLiked ? (post.likesCount || 0) + 1 : Math.max(0, (post.likesCount || 0) - 1),
              }
            }
            return post
          }),
        )

        const post = eventPosts.find((p) => p.id === postId)
        if (post?.isLiked) {
          toast.success("You've removed your like from this post (mock)")
        } else {
          toast.success("You've liked this post (mock)")
        }
      } else {
        toast.error("Could not process your like. Please try again.")
      }
    }
  }

  // Handle comment action
  const handleComment = async (postId: number, comment: string) => {
    if (!currentUser) {
      toast.error("Please log in to comment on posts")
      return
    }

    try {
      // In a real implementation, this would call your API
      console.log(`Adding comment to post ${postId}: ${comment}`)

      // Update the UI optimistically
      const newComment = {
        id: Math.floor(Math.random() * 1000),
        body: comment,
        created: new Date().toISOString(),
        user: {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
        },
      }

      setEventPosts(
        eventPosts.map((post) => {
          if (post.id === postId) {
            return {
              ...post,
              commensts: [...(post.commensts || []), newComment],
            }
          }
          return post
        }),
      )

      toast.success("Your comment has been posted successfully!")
    } catch (error) {
      console.error("Error adding comment:", error)
      toast.error("Could not post your comment. Please try again.")
    }
  }

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  // Handle select changes
  const handleSelectChange = (value: string) => {
    setEditForm((prev) => ({
      ...prev,
      statut: value,
    }))
  }

  // Handle event update
  const handleUpdateEvent = async () => {
    if (!event) return

    setUpdatingEvent(true)

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9090"
      const token = localStorage.getItem("token")

      // Prepare updated event data
      const updatedEvent = {
        ...event,
        titre: editForm.titre,
        description: editForm.description,
        lieu: editForm.lieu,
        date: editForm.date,
        statut: editForm.statut,
      }

      // Make API request to update event
      const response = await axios.put(`${apiUrl}/event/api/events/update`, updatedEvent, {
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
      })

      if (response.data) {
        // Update local state with updated event
        setEvent(response.data)
        toast.success("Event updated successfully!")
        setShowEditModal(false)
      } else {
        toast.error("Failed to update event. Please try again.")
      }
    } catch (error) {
      console.error("Error updating event:", error)
      toast.error("An error occurred while updating the event.")
    } finally {
      setUpdatingEvent(false)
    }
  }

  // Handle image selection
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)

      // Create preview URL
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  // Handle image upload
  const handleImageUpload = async () => {
    if (!selectedFile || !event) return

    setUploadingImage(true)

    try {
      const result = await PrincipalService.uploadEventImage(event.id, selectedFile)

      if (result) {
        // Update the event images in state
        setEvent({
          ...event,
          eventImages: event.eventImages ? [...event.eventImages, result] : [result],
        })

        toast.success("Image uploaded successfully!")
        setShowImageUploadModal(false)
        setSelectedFile(null)
        setPreviewUrl(null)
      } else {
        toast.error("Failed to upload image")
      }
    } catch (error) {
      console.error("Error uploading image:", error)
      toast.error("An error occurred while uploading the image")
    } finally {
      setUploadingImage(false)
    }
  }

  // Handle image deletion
  const handleImageDelete = async (imageId: number) => {
    if (!event) return

    try {
      const success = await PrincipalService.deleteEventImage(imageId)

      if (success) {
        // Update the event images in state
        setEvent({
          ...event,
          eventImages: event.eventImages?.filter((img) => img.id !== imageId) || [],
        })

        toast.success("Image deleted successfully!")
      } else {
        toast.error("Failed to delete image")
      }
    } catch (error) {
      console.error("Error deleting image:", error)
      toast.error("An error occurred while deleting the image")
    }
  }

  // Handle post creation
  const handlePostCreated = () => {
    // Refresh the event posts
    fetchEventPosts()
  }

  // Mock sponsors data
  const sponsors = [
    { id: 1, name: "TechCorp", logo: "/techcorp-headquarters.png" },
    { id: 2, name: "InnovateCo", logo: "/generic-company-logo.png" },
    { id: 3, name: "FutureTech", logo: "/futuretech-cityscape.png" },
    { id: 4, name: "CreativeMinds", logo: "/abstract-creative-logo.png" },
  ]

  // Add these handler functions inside the component, before the return statement

  // Handle post edit
  const handleEditPost = (post: EventPost) => {
    setCurrentEditPost(post)
    setEditPostForm({
      title: post.title,
      body: post.body,
    })
    setShowEditPostModal(true)
  }

  // Handle post update
  const handleUpdatePost = async () => {
    if (!currentEditPost) return

    setIsUpdatingPost(true)
    try {
      const success = await PostService.updatePost(currentEditPost.id, {
        title: editPostForm.title,
        body: editPostForm.body,
      })

      if (success) {
        // Update the post in the local state
        setEventPosts(
          eventPosts.map((post) =>
            post.id === currentEditPost.id ? { ...post, title: editPostForm.title, body: editPostForm.body } : post,
          ),
        )

        toast.success("Post updated successfully")
        setShowEditPostModal(false)
      } else {
        toast.error("Failed to update post")
      }
    } catch (error) {
      console.error("Error updating post:", error)
      toast.error("An error occurred while updating the post")
    } finally {
      setIsUpdatingPost(false)
    }
  }

  // Handle post delete confirmation
  const handleDeletePostConfirm = (postId: number) => {
    setPostToDelete(postId)
    setShowDeletePostConfirmation(true)
  }

  // Handle post delete
  const handleDeletePost = async () => {
    if (!postToDelete) return

    try {
      const success = await PostService.deletePost(postToDelete)

      if (success) {
        // Remove the post from the local state
        setEventPosts(eventPosts.filter((post) => post.id !== postToDelete))
        toast.success("Post deleted successfully")
      } else {
        toast.error("Failed to delete post")
      }
    } catch (error) {
      console.error("Error deleting post:", error)
      toast.error("An error occurred while deleting the post")
    } finally {
      setShowDeletePostConfirmation(false)
      setPostToDelete(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <DashboardNavbar />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-64 bg-gray-300 rounded-xl mb-6"></div>
            <div className="h-8 bg-gray-300 rounded w-1/3 mb-4"></div>
            <div className="h-4 bg-gray-300 rounded w-1/4 mb-6"></div>
            <div className="flex gap-6">
              <div className="w-1/3">
                <div className="h-32 bg-gray-300 rounded-lg mb-4"></div>
                <div className="h-20 bg-gray-300 rounded-lg mb-4"></div>
              </div>
              <div className="w-2/3">
                <div className="h-64 bg-gray-300 rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <DashboardNavbar />
        <div className="container mx-auto px-4 py-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Error Loading Event</h2>
          <p className="mb-6">{error}</p>
          <Link href="/dashboard" className="text-purple-600 hover:underline">
            Return to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-gray-50">
        <DashboardNavbar />
        <div className="container mx-auto px-4 py-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Event Not Found</h2>
          <p className="mb-6">The event you're looking for doesn't exist or has been removed.</p>
          <Link href="/dashboard" className="text-purple-600 hover:underline">
            Return to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  const eventPassed = isEventPassed(event.date)

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNavbar />
      <Toaster position="top-right" />

      {/* Event Header with Cover Image or Carousel */}
      <div className="relative w-full h-64 md:h-80">
        {event.eventImages && event.eventImages.length > 0 ? (
          <div className="w-full h-full">
            <ImageCarousel
              images={event.eventImages.map((img) =>
                img.data ? `data:${img.type};base64,${img.data}` : `/placeholder.svg?height=400&width=800&query=event`,
              )}
              alt={event.titre}
              className="h-64 md:h-80"
            />
          </div>
        ) : (
          <>
            <Image
              src={randomHeaderImage || "/placeholder.svg?height=400&width=1200&query=event"}
              alt={event.titre}
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
          </>
        )}
      </div>

      <div className="container mx-auto px-4 -mt-16 relative z-10">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Event Info - Left Side (1/3) */}
          <div className="w-full md:w-1/3">
            <div className="sticky top-4">
              {/* Event Title and Info Card */}
              <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6 relative">
                {/* Edit button - only visible for organizers */}
                {isUserOrganizer && (
                  <button
                    onClick={() => setShowEditModal(true)}
                    className="absolute top-2 right-2 bg-purple-100 hover:bg-purple-200 text-purple-700 p-2 rounded-full transition-colors"
                    aria-label="Edit event"
                  >
                    <Edit size={16} />
                  </button>
                )}

                {/* Image upload button - only visible for organizers */}
                {isUserOrganizer && (
                  <button
                    onClick={() => setShowImageUploadModal(true)}
                    className="absolute top-2 right-12 bg-purple-100 hover:bg-purple-200 text-purple-700 p-2 rounded-full transition-colors"
                    aria-label="Upload image"
                  >
                    <ImageIcon size={16} />
                  </button>
                )}

                <div className="p-6">
                  <div className="mb-4">
                    <h1 className="text-2xl font-bold text-gray-900">{event.titre}</h1>
                  </div>

                  {/* Event Status Banner */}
                  <div
                    className={`mb-4 p-3 rounded-lg flex items-center ${
                      eventPassed ? "bg-red-50 shadow-sm shadow-red-200" : "bg-green-50 shadow-sm shadow-green-200"
                    }`}
                  >
                    <Calendar className={`mr-2 h-5 w-5 ${eventPassed ? "text-red-500" : "text-green-500"}`} />
                    <div>
                      <span className="font-medium">Status: </span>
                      <Badge variant={eventPassed ? "destructive" : "default"} className="ml-1">
                        {eventPassed ? "Event Ended" : "Upcoming Event"}
                      </Badge>
                    </div>
                  </div>

                  {/* Event Details */}
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center text-gray-700">
                      <Calendar className="h-5 w-5 mr-2 text-purple-600" />
                      <span>{formatDate(event.date)}</span>
                    </div>
                    <div className="flex items-center text-gray-700">
                      <MapPin className="h-5 w-5 mr-2 text-purple-600" />
                      <span>{event.lieu}</span>
                    </div>
                    {event.organizer && (
                      <div className="flex items-center text-gray-700">
                        <Users className="h-5 w-5 mr-2 text-purple-600" />
                        <span>Organized by {event.organizer.organizationName}</span>
                      </div>
                    )}
                  </div>

                  {/* Participate Button - only show if user is not the organizer */}
                  {!eventPassed && currentUser && !isUserOrganizer && (
                    <div className="mb-4">
                      <button
                        onClick={handleParticipationToggle}
                        disabled={participationLoading}
                        className={`w-full flex items-center justify-center gap-2 py-2 px-4 rounded-md transition-colors ${
                          isParticipating
                            ? "bg-red-100 text-red-700 hover:bg-red-200"
                            : "bg-purple-600 text-white hover:bg-purple-700"
                        }`}
                      >
                        {participationLoading ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : isParticipating ? (
                          <>
                            <UserMinus className="h-5 w-5" />
                            Leave Event
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-5 w-5" />
                            Participate
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Event Description */}
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold mb-2">About This Event</h2>
                    <p className="text-gray-700 text-sm">{event.description}</p>
                  </div>

                  {/* Event Images Management - only visible for organizers */}
                  {isUserOrganizer && event.eventImages && event.eventImages.length > 0 && (
                    <div className="mb-4">
                      <h2 className="text-lg font-semibold mb-2">Event Images</h2>
                      <div className="grid grid-cols-2 gap-2">
                        {event.eventImages.map((img) => (
                          <div key={img.id} className="relative group">
                            <Image
                              src={
                                img.data
                                  ? `data:${img.type};base64,${img.data}`
                                  : `/placeholder.svg?height=100&width=100&query=event`
                              }
                              alt={img.name || "Event image"}
                              width={150}
                              height={100}
                              className="object-cover rounded-md h-20 w-full"
                            />
                            <button
                              onClick={() => handleImageDelete(img.id)}
                              className="absolute inset-0 flex items-center justify-center bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity rounded-md"
                              aria-label="Delete image"
                            >
                              <Trash2 className="h-5 w-5 text-white" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Sponsors Banner */}
              <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
                <div className="p-4">
                  <h2 className="text-lg font-semibold mb-3">Event Sponsors</h2>
                  {event.sponsors && event.sponsors.length > 0 ? (
                    <div className="flex flex-wrap gap-3 justify-center">
                      {event.sponsors.map((sponsor: {
                        id: number;
                        companyName: string;
                        logo?: {
                          type: string;
                          data: string;
                        };
                        verified: boolean;
                      }) => (
                        <div key={sponsor.id} className="text-center">
                          <div className="bg-gray-50 p-2 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                            {sponsor.logo ? (
                              <Image
                                src={`data:${sponsor.logo.type};base64,${sponsor.logo.data}`}
                                alt={sponsor.companyName}
                                width={80}
                                height={40}
                                className="object-contain h-8"
                              />
                            ) : (
                              <div className="w-20 h-8 bg-gray-200 rounded flex items-center justify-center">
                                <span className="text-xs text-gray-500">No logo</span>
                              </div>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-medium text-gray-700">{sponsor.companyName}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-gray-500">
                      No sponsors for this event yet
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Event Posts - Right Side (2/3) */}
          <div className="w-full md:w-2/3">
            <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
              <div className="p-4 bg-purple-600 text-white">
                <h2 className="text-lg font-semibold">Event Feed</h2>
              </div>

              <div className="p-4">
                {/* Post Creation Form - only visible for organizers */}
                {isUserOrganizer && currentUser && (
                  <PostCreationForm
                    eventId={Number(params.id)}
                    onPostCreated={fetchEventPosts}
                    currentUser={currentUser}
                  />
                )}

                {isLoadingPosts ? (
                  <div className="space-y-6">
                    {[1, 2].map((_, index) => (
                      <div key={index} className="animate-pulse">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                          <div>
                            <div className="h-4 w-32 bg-gray-200 rounded mb-1"></div>
                            <div className="h-3 w-24 bg-gray-200 rounded"></div>
                          </div>
                        </div>
                        <div className="h-5 bg-gray-200 rounded-md w-3/4 mb-2"></div>
                        <div className="h-20 bg-gray-200 rounded-md mb-3"></div>
                        <div className="h-40 bg-gray-200 rounded-md mb-3"></div>
                        <div className="flex justify-between">
                          <div className="h-8 w-20 bg-gray-200 rounded-md"></div>
                          <div className="h-8 w-20 bg-gray-200 rounded-md"></div>
                          <div className="h-8 w-20 bg-gray-200 rounded-md"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : eventPosts.length > 0 ? (
                  <div className="space-y-6">
                    {eventPosts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        currentUserId={currentUser?.id || 0}
                        onLike={handleLike}
                        onComment={handleComment}
                        isOrganizer={isUserOrganizer}
                        onDelete={handleDeletePostConfirm}
                        onEdit={handleEditPost}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10">
                    <div className="mb-4 text-gray-400">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-12 w-12 mx-auto"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
                        />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-700 mb-2">No Updates Yet</h3>
                    <p className="text-gray-500 mb-6">Soon you will get updates about this event!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Leave Event Confirmation Dialog */}
      {event && (
        <ConfirmationDialog
          isOpen={showLeaveConfirmation}
          title="Leave Event"
          message={`Are you sure you want to leave "${event.titre}"?`}
          confirmText="Leave Event"
          cancelText="Cancel"
          onConfirm={leaveEvent}
          onCancel={() => setShowLeaveConfirmation(false)}
        />
      )}

      {/* Edit Event Modal */}
      {showEditModal && event && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-semibold">Edit Event</h2>
              <button onClick={() => setShowEditModal(false)} className="text-gray-500 hover:text-gray-700">
                <X size={20} />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="titre">Event Title</Label>
                <Input
                  id="titre"
                  name="titre"
                  value={editForm.titre}
                  onChange={handleInputChange}
                  placeholder="Event title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={editForm.description}
                  onChange={handleInputChange}
                  placeholder="Event description"
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lieu">Location</Label>
                <Input
                  id="lieu"
                  name="lieu"
                  value={editForm.lieu}
                  onChange={handleInputChange}
                  placeholder="Event location"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Date and Time</Label>
                <Input
                  id="date"
                  name="date"
                  type="datetime-local"
                  value={formatDateForInput(editForm.date)}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="statut">Status</Label>
                <Select value={editForm.statut} onValueChange={handleSelectChange}>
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
            </div>

            <div className="p-4 border-t flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowEditModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateEvent} disabled={updatingEvent}>
                {updatingEvent ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Event"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Image Upload Modal */}
      {showImageUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-semibold">Upload Event Image</h2>
              <button
                onClick={() => {
                  setShowImageUploadModal(false)
                  setSelectedFile(null)
                  setPreviewUrl(null)
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              {previewUrl ? (
                <div className="mb-4 relative">
                  <Image
                    src={previewUrl || "/placeholder.svg"}
                    alt="Preview"
                    width={400}
                    height={300}
                    className="w-full h-auto max-h-[300px] object-contain rounded-md"
                  />
                  <button
                    onClick={() => {
                      setSelectedFile(null)
                      setPreviewUrl(null)
                    }}
                    className="absolute top-2 right-2 bg-red-500 p-1 rounded-full text-white"
                    aria-label="Remove image"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-md p-8 text-center cursor-pointer mb-4 hover:bg-gray-50"
                >
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">Click to select an image</p>
                  <p className="text-xs text-gray-400">(JPG, PNG, GIF up to 5MB)</p>
                </div>
              )}

              <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleImageSelect} />
            </div>

            <div className="p-4 border-t flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowImageUploadModal(false)
                  setSelectedFile(null)
                  setPreviewUrl(null)
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleImageUpload}
                disabled={!selectedFile || uploadingImage}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {uploadingImage ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  "Upload Image"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      {showEditPostModal && (
        <Dialog open={showEditPostModal} onOpenChange={setShowEditPostModal}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Edit Post</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="post-title">Title</Label>
                <Input
                  id="post-title"
                  value={editPostForm.title}
                  onChange={(e) => setEditPostForm({ ...editPostForm, title: e.target.value })}
                  placeholder="Post title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="post-body">Content</Label>
                <Textarea
                  id="post-body"
                  value={editPostForm.body}
                  onChange={(e) => setEditPostForm({ ...editPostForm, body: e.target.value })}
                  placeholder="Post content"
                  rows={5}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowEditPostModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdatePost} disabled={isUpdatingPost}>
                {isUpdatingPost ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Post"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Post Confirmation Dialog */}
      {event && (
        <ConfirmationDialog
          isOpen={showDeletePostConfirmation}
          title="Delete Post"
          message="Are you sure you want to delete this post? This action cannot be undone."
          confirmText="Delete"
          cancelText="Cancel"
          onConfirm={handleDeletePost}
          onCancel={() => setShowDeletePostConfirmation(false)}
        />
      )}
    </div>
  )
}
