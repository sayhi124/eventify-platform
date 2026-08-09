"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, Users, Calendar, MapPin, Clock, UserMinus, Search, AlertCircle, RefreshCw } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import Image from "next/image"
import EventService from "@/services/event-service"
import type { Event } from "@/services/event-service"
import { Input } from "@/components/ui/input"

// Define the User type based on the API response
interface User {
  id: number
  name: string
  email: string
  profileImage?: string | null
}

export function ParticipantManagement() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [eventParticipants, setEventParticipants] = useState<Record<number, User[]>>({})
  const [loadingParticipants, setLoadingParticipants] = useState<Record<number, boolean>>({})
  const [participantsError, setParticipantsError] = useState<Record<number, string | null>>({})
  const [processingRemoval, setProcessingRemoval] = useState<{ eventId: number | null; userId: number | null }>({
    eventId: null,
    userId: null,
  })
  const [searchTerm, setSearchTerm] = useState("")
  const [expandedEvents, setExpandedEvents] = useState<Record<number, boolean>>({})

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

  // Toggle event expansion to show/hide participants
  const toggleEventExpansion = (eventId: number) => {
    setExpandedEvents((prev) => ({
      ...prev,
      [eventId]: !prev[eventId],
    }))

    // Fetch participants if expanding and not already loaded
    if (!expandedEvents[eventId] && !eventParticipants[eventId]) {
      fetchEventParticipants(eventId)
    }
  }

  // Fetch participants for a specific event
  const fetchEventParticipants = async (eventId: number) => {
    setLoadingParticipants((prev) => ({ ...prev, [eventId]: true }))
    setParticipantsError((prev) => ({ ...prev, [eventId]: null }))

    try {
      const participants = await EventService.getEventParticipants(eventId)
      setEventParticipants((prev) => ({ ...prev, [eventId]: participants }))

      // Update the event's participant count with the actual number
      setEvents((prevEvents) =>
        prevEvents.map((event) =>
          event.id === eventId ? { ...event, participantsCount: participants.length } : event,
        ),
      )
    } catch (error: any) {
      console.error(`Error fetching participants for event ${eventId}:`, error)
      setParticipantsError((prev) => ({
        ...prev,
        [eventId]: `Failed to load participants: ${error.message || "Unknown error"}`,
      }))
      toast({
        title: "Error Loading Participants",
        description: `There was a problem loading participants for this event. ${
          error.message || "Please try again later."
        }`,
        variant: "destructive",
      })
    } finally {
      setLoadingParticipants((prev) => ({ ...prev, [eventId]: false }))
    }
  }

  // Remove a participant from an event
  const removeParticipant = async (eventId: number, userId: number) => {
    setProcessingRemoval({ eventId, userId })

    try {
      await EventService.leaveEvent(eventId, userId)

      // Update the participants list
      const updatedParticipants = eventParticipants[eventId]?.filter((user) => user.id !== userId) || []
      setEventParticipants((prev) => ({
        ...prev,
        [eventId]: updatedParticipants,
      }))

      // Update the participant count for the event
      setEvents((prevEvents) =>
        prevEvents.map((event) =>
          event.id === eventId ? { ...event, participantsCount: updatedParticipants.length } : event,
        ),
      )

      toast({
        title: "Participant Removed",
        description: "The participant has been removed from the event successfully.",
      })
    } catch (error: any) {
      console.error(`Error removing participant ${userId} from event ${eventId}:`, error)
      toast({
        title: "Error",
        description: `Failed to remove participant: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setProcessingRemoval({ eventId: null, userId: null })
    }
  }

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
        <h2 className="text-2xl font-bold text-purple-900">Participant Management</h2>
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
              <Card key={event.id} className="overflow-hidden hover:shadow-md transition-all duration-300">
                <div className="flex flex-col md:flex-row">
                  {/* Event Image */}
                  <div className="w-full md:w-1/4 h-40 md:h-auto relative">
                    <div className="h-full w-full md:absolute inset-0">
                      <Image
                        src={getImageUrl(event) || "/placeholder.svg"}
                        alt={event.titre}
                        className="object-cover h-full w-full"
                        width={300}
                        height={200}
                      />
                    </div>
                  </div>

                  {/* Event Details */}
                  <CardContent className="flex-1 p-5">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{event.titre}</h3>
                        <Badge className={`${getStatusColor(event.statut)} mt-1`}>
                          {event.statut?.charAt(0).toUpperCase() + event.statut?.slice(1) || "Upcoming"}
                        </Badge>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleEventExpansion(event.id)}
                        className="text-purple-600 border-purple-200 hover:bg-purple-50"
                      >
                        <Users className="h-4 w-4 mr-2" />
                        {expandedEvents[event.id] ? "Hide Participants" : "Show Participants"}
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
                        <Users className="h-4 w-4 mr-2 text-purple-600 flex-shrink-0" />
                        <span>
                          {eventParticipants[event.id]
                            ? `${eventParticipants[event.id].length} participants`
                            : event.participantsCount
                              ? `${event.participantsCount} participants`
                              : "Loading participants..."}
                        </span>
                      </div>
                    </div>

                    {/* Participants Section */}
                    {expandedEvents[event.id] && (
                      <div className="mt-4 border-t pt-4">
                        <h4 className="text-md font-medium text-gray-800 mb-3">Event Participants</h4>

                        {loadingParticipants[event.id] ? (
                          <div className="flex justify-center items-center h-20">
                            <Loader2 className="h-5 w-5 animate-spin text-purple-600 mr-2" />
                            <span className="text-gray-600">Loading participants...</span>
                          </div>
                        ) : participantsError[event.id] ? (
                          <div className="bg-red-50 text-red-700 p-3 rounded-md text-sm">
                            {participantsError[event.id]}
                            <Button
                              variant="link"
                              size="sm"
                              className="text-red-700 p-0 h-auto ml-2"
                              onClick={() => fetchEventParticipants(event.id)}
                            >
                              Retry
                            </Button>
                          </div>
                        ) : !eventParticipants[event.id] || eventParticipants[event.id].length === 0 ? (
                          <p className="text-gray-500 text-center py-4">No participants for this event yet.</p>
                        ) : (
                          <ScrollArea className="h-60 rounded-md border p-2">
                            <div className="space-y-2">
                              {eventParticipants[event.id].map((participant) => (
                                <div
                                  key={participant.id}
                                  className="flex items-center justify-between bg-gray-50 rounded-md p-3"
                                >
                                  <div className="flex items-center space-x-3">
                                    <Avatar className="h-8 w-8">
                                      <AvatarImage src={participant.profileImage || undefined} alt={participant.name} />
                                      <AvatarFallback>{participant.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="font-medium text-gray-800">{participant.name}</p>
                                      <p className="text-xs text-gray-500">{participant.email}</p>
                                    </div>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                    onClick={() => removeParticipant(event.id, participant.id)}
                                    disabled={
                                      processingRemoval.eventId === event.id &&
                                      processingRemoval.userId === participant.id
                                    }
                                  >
                                    {processingRemoval.eventId === event.id &&
                                    processingRemoval.userId === participant.id ? (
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
