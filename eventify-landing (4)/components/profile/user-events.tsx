"use client"

import { useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { Calendar, MapPin, Star, Loader2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/use-toast"
import type { Event as AuthEvent } from "@/services/auth-service"
import ProfileService from "@/services/profile-service"

interface UserEventsProps {
  userId: number
  events: AuthEvent[]
  showAll?: boolean
  onEventUpdate?: () => Promise<void>
}

export function UserEvents({ userId, events, showAll = true, onEventUpdate }: UserEventsProps) {
  const [selectedEvent, setSelectedEvent] = useState<AuthEvent | null>(null)
  const [rating, setRating] = useState<number>(5)
  const [feedbackMessage, setFeedbackMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);


  // Ensure events is always an array
  const eventsArray = Array.isArray(events) ? events : []

  const handleSubmitFeedback = async () => {
    if (!selectedEvent) return

    try {
      setIsSubmitting(true)

      const success = await ProfileService.submitEventFeedback(userId, selectedEvent.id, rating, feedbackMessage)

      if (success) {
        toast({
          title: "Feedback Submitted",
          description: "Thank you for your feedback!",
        })
        setFeedbackMessage("")
        setRating(5)
        setSelectedEvent(null)
        
        // Call onEventUpdate if provided
        if (onEventUpdate) {
          await onEventUpdate()
        }
      } else {
        throw new Error("Failed to submit feedback")
      }
    } catch (error) {
      console.error("Error submitting feedback:", error)
      toast({
        title: "Error",
        description: "Failed to submit feedback. Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Format date for display
  const formatEventDate = (dateString: string) => {
    if (!dateString) return "Date TBA"

    try {
      const date = new Date(dateString)
      // Check if date is valid before formatting
      if (isNaN(date.getTime())) {
        return "Date TBA"
      }
      return format(date, "MMMM d, yyyy")
    } catch (error) {
      return "Date TBA"
    }
  }

  // Get event image
  const getEventImage = (event: AuthEvent, index: number) => {
    if (event.eventImages && event.eventImages.length > 0 && event.eventImages[0]) {
      return `data:${event.eventImages[0].type};base64,${event.eventImages[0].data}`
    }

    // Use a consistent fallback based on event ID or index
    const imageId = event.id ? (event.id % 5) + 1 : (index % 5) + 1
    return `/event-${imageId}.jpg`
  }

  if (eventsArray.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <Calendar className="h-12 w-12 text-gray-300 mb-4" />
        <h3 className="text-xl font-medium text-gray-700 mb-2">No Events Found</h3>
        <p className="text-gray-500 text-center mb-6">You are not participating in any events yet.</p>
        <Button onClick={() => router.push("/dashboard")}>Explore Events</Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {eventsArray.map((event, index) => (
        <Card key={event.id || index} className="overflow-hidden hover:shadow-md transition-shadow">
          <div className="relative h-36">
            <Image
              src={getEventImage(event, index) || "/placeholder.svg"}
              alt={event.titre || "Event"}
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
            <div className="absolute bottom-3 left-3 right-3">
              <div className="text-white font-bold text-lg truncate">{event.titre}</div>
              <div className="text-white/80 text-xs">{formatEventDate(event.date)}</div>
            </div>
          </div>
          <CardContent className="p-3">
            <div className="flex items-center text-gray-500 text-xs mb-3">
              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
              <span className="truncate">{event.lieu}</span>
            </div>

            <Dialog>
  <DialogTrigger asChild>
    <Button
      variant="outline"
      size="sm"
      className="w-full text-xs"
      onClick={() => setSelectedEvent(event)}
    >
      Leave Feedback
    </Button>
  </DialogTrigger>
  <DialogContent className="sm:max-w-[425px]">
    <DialogHeader>
      <DialogTitle>Event Feedback</DialogTitle>
      <DialogDescription>
        Share your thoughts about {selectedEvent?.titre}
      </DialogDescription>
    </DialogHeader>
    <div className="grid gap-4 py-4">
      <div className="space-y-2">
        <Label htmlFor="rating">Rating</Label>
        <div
          className="flex justify-center space-x-2"
          onMouseLeave={() => setHoveredRating(null)}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              onMouseEnter={() => setHoveredRating(value)}
              className="focus:outline-none transition-transform hover:scale-110"
              aria-label={`Rate ${value} stars`}
            >
              <Star
                className={`h-6 w-6 ${
                  value <= (hoveredRating ?? rating)
                    ? "text-purple-600 fill-purple-600"
                    : "text-gray-300"
                }`}
              />
            </button>
          ))}
        </div>
        <p className="mt-1 text-sm font-medium text-center">
          {rating > 0 ? (
            <span className="text-purple-600">
              {rating === 1 && "Poor"}
              {rating === 2 && "Fair"}
              {rating === 3 && "Good"}
              {rating === 4 && "Very Good"}
              {rating === 5 && "Excellent"}
            </span>
          ) : (
            <span className="text-gray-400">Select a rating</span>
          )}
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="feedback">Your Feedback</Label>
        <Textarea
          id="feedback"
          placeholder="Share your experience with this event..."
          value={feedbackMessage}
          onChange={(e) => setFeedbackMessage(e.target.value)}
          rows={4}
        />
      </div>
    </div>
    <DialogFooter>
      <Button
        type="submit"
        onClick={handleSubmitFeedback}
        disabled={isSubmitting || !feedbackMessage.trim()}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Submitting...
          </>
        ) : (
          "Submit Feedback"
        )}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
