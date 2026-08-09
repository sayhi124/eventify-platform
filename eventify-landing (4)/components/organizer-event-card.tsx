"use client"

import type React from "react"

import { useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { formatDistanceToNow } from "date-fns"
import { MapPin, Users, Trash2, Clock, Eye } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import EventService from "@/services/event-service"
import type { Event } from "@/services/event-service"

interface OrganizerEventCardProps {
  event: Event
  onDelete: (eventId: number) => void
  customActions?: React.ReactNode
}

export function OrganizerEventCard({ event, onDelete, customActions }: OrganizerEventCardProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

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

  // Handle delete event
  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const success = await EventService.deleteEvent(event.id)
      if (success) {
        toast({
          title: "Success",
          description: "Event deleted successfully",
        })
        onDelete(event.id)
      } else {
        throw new Error("Failed to delete event")
      }
    } catch (error) {
      console.error("Error deleting event:", error)
      toast({
        title: "Error",
        description: "Failed to delete event. Please try again.",
        variant: "destructive",
      })

      // For development environment, still remove from UI
      if (process.env.NODE_ENV !== "production") {
        onDelete(event.id)
      }
    } finally {
      setIsDeleting(false)
      setShowDeleteConfirmation(false)
    }
  }

  // Handle view event
  const handleViewEvent = () => {
    router.push(`/events/${event.id}`)
  }

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 group border-gray-200 hover:border-purple-200 h-full flex flex-col">
      <div className="relative h-48">
        <Image
          src={getImageUrl(event) || "/placeholder.svg"}
          alt={event.titre}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>

        {/* Status Badge */}
        <div className="absolute top-3 right-3">
          <Badge className={`${getStatusColor(event.statut)}`}>
            {event.statut?.charAt(0).toUpperCase() + event.statut?.slice(1) || "Upcoming"}
          </Badge>
        </div>

        {/* Title */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="text-white font-bold text-lg truncate">{event.titre}</h3>
        </div>

      </div>

      <CardContent className="p-5 flex flex-col flex-grow">
        <div className="space-y-3 mb-4 flex-grow">
          <div className="flex items-center text-gray-600 text-sm">
            <Clock className="h-4 w-4 mr-2 text-purple-600 flex-shrink-0" />
            <span>{formatDate(event.date)}</span>
          </div>

          <div className="flex items-center text-gray-600 text-sm">
            <MapPin className="h-4 w-4 mr-2 text-purple-600 flex-shrink-0" />
            <span className="truncate">{event.lieu}</span>
          </div>

          <div className="flex items-center text-gray-600 text-sm">
            <Users className="h-4 w-4 mr-2 text-purple-600 flex-shrink-0" />
            <span>{event.participantsCount || 0} participants</span>
          </div>
        </div>

        {customActions ? (
          customActions
        ) : (
          <div className="flex justify-between gap-2 pt-3 border-t border-gray-100">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-purple-600 border-purple-200 hover:bg-purple-50 hover:text-purple-700"
              onClick={handleViewEvent}
            >
              <Eye className="h-3.5 w-3.5 mr-1" />
              View
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
              onClick={() => setShowDeleteConfirmation(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showDeleteConfirmation}
        title="Delete Event"
        message="Are you sure you want to delete this event? This action cannot be undone and will remove all associated data."
        confirmText={isDeleting ? "Deleting..." : "Delete Event"}
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirmation(false)}
      />
    </Card>
  )
}

