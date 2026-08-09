"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useToast } from "@/components/ui/use-toast"
import {
  Loader2,
  Calendar,
  Search,
  AlertCircle,
  RefreshCw,
  Star,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  MessageSquare,
} from "lucide-react"
import { formatDistanceToNow, format } from "date-fns"
import Image from "next/image"
import EventService from "@/services/event-service"
import FeedbackService from "@/services/feedback-service"
import type { Event } from "@/services/event-service"
import type { Feedback } from "@/services/feedback-service"
import { Input } from "@/components/ui/input"

export function FeedbackManagement() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [eventFeedbacks, setEventFeedbacks] = useState<Record<number, Feedback[]>>({})
  const [loadingFeedbacks, setLoadingFeedbacks] = useState<Record<number, boolean>>({})
  const [feedbacksError, setFeedbacksError] = useState<Record<number, string | null>>({})
  const [expandedEvents, setExpandedEvents] = useState<Record<number, boolean>>({})
  const [searchTerm, setSearchTerm] = useState("")

  const { toast } = useToast()

  // Fetch events on component mount
  useEffect(() => {
    fetchEvents()
  }, [])

  // Fetch events organized by the current user
  const fetchEvents = async () => {
    setLoading(true)
    setError(null)

    try {
      const organizerEvents = await EventService.getOrganizerEvents()
      setEvents(organizerEvents)

      // Initialize expanded state for all events
      const initialExpandedState: Record<number, boolean> = {}
      organizerEvents.forEach((event) => {
        initialExpandedState[event.id] = false
      })
      setExpandedEvents(initialExpandedState)
    } catch (error: any) {
      console.error("Error fetching organizer events:", error)
      setError(`Failed to load events: ${error.message || "Unknown error"}`)
      toast({
        title: "Error Loading Events",
        description: `There was a problem loading your events. ${error.message || "Please try again later."}`,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Toggle event expansion to show/hide feedbacks
  const toggleEventExpansion = (eventId: number) => {
    setExpandedEvents((prev) => ({
      ...prev,
      [eventId]: !prev[eventId],
    }))

    // Fetch feedbacks if expanding and not already loaded
    if (!expandedEvents[eventId] && !eventFeedbacks[eventId]) {
      fetchEventFeedbacks(eventId)
    }
  }

  // Fetch feedbacks for a specific event
  const fetchEventFeedbacks = async (eventId: number) => {
    setLoadingFeedbacks((prev) => ({ ...prev, [eventId]: true }))
    setFeedbacksError((prev) => ({ ...prev, [eventId]: null }))

    try {
      const feedbacks = await FeedbackService.getEventFeedback(eventId)
      setEventFeedbacks((prev) => ({ ...prev, [eventId]: feedbacks }))
    } catch (error: any) {
      console.error(`Error fetching feedbacks for event ${eventId}:`, error)
      setFeedbacksError((prev) => ({
        ...prev,
        [eventId]: `Failed to load feedbacks: ${error.message || "Unknown error"}`,
      }))
      toast({
        title: "Error Loading Feedbacks",
        description: `There was a problem loading feedbacks for this event. ${
          error.message || "Please try again later."
        }`,
        variant: "destructive",
      })
    } finally {
      setLoadingFeedbacks((prev) => ({ ...prev, [eventId]: false }))
    }
  }

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return formatDistanceToNow(date, { addSuffix: true })
    } catch (error) {
      return "Date unknown"
    }
  }

  // Format date with time for display
  const formatDateTime = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return format(date, "PPp") // Format: Apr 29, 2023, 1:30 PM
    } catch (error) {
      return "Date unknown"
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

  // Get user profile image URL
  const getUserImageUrl = (feedback: Feedback) => {
    if (feedback.user?.profileImage?.data) {
      return `data:${feedback.user.profileImage.type};base64,${feedback.user.profileImage.data}`
    }
    return null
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

  // Get rating text
  const getRatingText = (rating: number) => {
    switch (rating) {
      case 1:
        return "Poor"
      case 2:
        return "Fair"
      case 3:
        return "Good"
      case 4:
        return "Very Good"
      case 5:
        return "Excellent"
      default:
        return ""
    }
  }

  // Filter events based on search term
  const filteredEvents = events.filter((event) => event.titre.toLowerCase().includes(searchTerm.toLowerCase()))

  // Render loading state
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        <span className="ml-2 text-lg text-gray-600">Loading events...</span>
      </div>
    )
  }

  // Render error state
  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-md p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="h-8 w-8 text-red-600" />
        </div>
        <h3 className="text-xl font-semibold mb-2">Error Loading Events</h3>
        <p className="text-gray-600 mb-6">{error}</p>
        <Button className="bg-purple-600 hover:bg-purple-700" onClick={fetchEvents}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    )
  }

  // Render empty state
  if (events.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-8 text-center">
        <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Calendar className="h-8 w-8 text-purple-600" />
        </div>
        <h3 className="text-xl font-semibold mb-2">No Events Found</h3>
        <p className="text-gray-600">You haven't created any events yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-purple-900">Feedback Collection</h2>
        <div className="relative w-64">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search events..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
              {searchTerm && (
                <Button variant="outline" className="mt-4" onClick={() => setSearchTerm("")}>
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleEventExpansion(event.id)}
                        className="text-purple-600 border-purple-200 hover:bg-purple-50"
                      >
                        {expandedEvents[event.id] ? (
                          <>
                            <ChevronUp className="h-4 w-4 mr-2" />
                            Hide Feedbacks
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-4 w-4 mr-2" />
                            Show Feedbacks
                          </>
                        )}
                      </Button>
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
                        <MessageSquare className="h-4 w-4 mr-2 text-purple-600 flex-shrink-0" />
                        <span>
                          {eventFeedbacks[event.id]
                            ? `${eventFeedbacks[event.id].length} feedback${
                                eventFeedbacks[event.id].length !== 1 ? "s" : ""
                              }`
                            : "No feedbacks yet"}
                        </span>
                      </div>
                    </div>

                    {/* Feedbacks Section */}
                    {expandedEvents[event.id] && (
                      <div className="mt-4 border-t pt-4">
                        <h4 className="text-md font-medium text-gray-800 mb-3">Event Feedbacks</h4>

                        {loadingFeedbacks[event.id] ? (
                          <div className="flex justify-center items-center h-20">
                            <Loader2 className="h-5 w-5 animate-spin text-purple-600 mr-2" />
                            <span className="text-gray-600">Loading feedbacks...</span>
                          </div>
                        ) : feedbacksError[event.id] ? (
                          <div className="bg-red-50 text-red-700 p-3 rounded-md text-sm">
                            {feedbacksError[event.id]}
                            <Button
                              variant="link"
                              size="sm"
                              className="text-red-700 p-0 h-auto ml-2"
                              onClick={() => fetchEventFeedbacks(event.id)}
                            >
                              Retry
                            </Button>
                          </div>
                        ) : !eventFeedbacks[event.id] || eventFeedbacks[event.id].length === 0 ? (
                          <p className="text-gray-500 text-center py-4">No feedbacks for this event yet.</p>
                        ) : (
                          <ScrollArea className="h-60 rounded-md border p-2">
                            <div className="space-y-4">
                              {eventFeedbacks[event.id].map((feedback) => (
                                <Card key={feedback.id} className="overflow-hidden">
                                  <CardContent className="p-4">
                                    <div className="flex justify-between items-start mb-4">
                                      <div className="flex items-start space-x-3">
                                        <Avatar className="h-10 w-10">
                                          {feedback.user?.profileImage ? (
                                            <AvatarImage
                                              src={getUserImageUrl(feedback) || undefined}
                                              alt={feedback.user.name}
                                            />
                                          ) : null}
                                          <AvatarFallback>
                                            {feedback.user?.name
                                              ? feedback.user.name.substring(0, 2).toUpperCase()
                                              : "??"}
                                          </AvatarFallback>
                                        </Avatar>
                                        <div>
                                          <h3 className="font-medium">{feedback.user?.name || "Anonymous"}</h3>
                                          <p className="text-xs text-gray-500">{feedback.user?.email || "No email"}</p>
                                          <p className="text-xs text-gray-500">{formatDateTime(feedback.createdAt)}</p>
                                        </div>
                                      </div>
                                      <div className="flex flex-col items-end">
                                        <div className="flex">
                                          {[1, 2, 3, 4, 5].map((star) => (
                                            <Star
                                              key={star}
                                              className={`h-5 w-5 ${
                                                star <= feedback.rating
                                                  ? "fill-purple-600 text-purple-600"
                                                  : "text-gray-300"
                                              }`}
                                            />
                                          ))}
                                        </div>
                                        <p className="mt-1 text-xs text-purple-600 font-medium">
                                          {getRatingText(feedback.rating)}
                                        </p>
                                      </div>
                                    </div>

                                    <p className="text-gray-700">{feedback.message}</p>
                                  </CardContent>
                                </Card>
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
