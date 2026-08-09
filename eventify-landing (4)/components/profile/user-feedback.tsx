"use client"

import { useEffect, useState } from "react"
import { MessageSquare, Loader2, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { format } from "date-fns"
import ProfileService, { type EventFeedback } from "@/services/profile-service"

// Function to safely parse dates in the format "2025-05-13 13:08:24.000000"
function parseDate(dateString: string | undefined | null): Date | null {
  if (!dateString) return null

  try {
    // First try to parse as ISO string (which might work for some formats)
    const date = new Date(dateString)
    if (!isNaN(date.getTime())) return date

    // If that fails, try to parse the specific format "2025-05-13 13:08:24.000000"
    const regex = /^(\d{4})-(\d{2})-(\d{2})\s(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?$/
    const match = dateString.match(regex)

    if (match) {
      const [_, year, month, day, hours, minutes, seconds] = match
      // Note: month is 0-indexed in JavaScript Date
      return new Date(
        Number.parseInt(year),
        Number.parseInt(month) - 1,
        Number.parseInt(day),
        Number.parseInt(hours),
        Number.parseInt(minutes),
        Number.parseInt(seconds),
      )
    }

    return null
  } catch (error) {
    console.error("Error parsing date:", error)
    return null
  }
}

function formatDate(dateString: string | undefined | null): string {
  const date = parseDate(dateString)
  if (!date) return "No date available"

  try {
    return format(date, "MMMM d, yyyy")
  } catch (error) {
    console.error("Error formatting date:", error)
    return "No date available"
  }
}

interface UserFeedbackProps {
  userId: number
}

export function UserFeedback({ userId }: UserFeedbackProps) {
  const [feedback, setFeedback] = useState<EventFeedback[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchFeedback = async () => {
      setIsLoading(true)
      try {
        // Fetch both event feedback and app feedback
        const eventFeedback = await ProfileService.getUserEventFeedbacks(userId)
        const appFeedback = await ProfileService.getUserAppFeedbacks(userId)

        // Combine both types of feedback
        const allFeedback = [...eventFeedback, ...appFeedback]

        // Sort by date (newest first)
        allFeedback.sort((a, b) => {
          const dateA = parseDate(a.createdAt)?.getTime() || 0
          const dateB = parseDate(b.createdAt)?.getTime() || 0
          return dateB - dateA
        })

        setFeedback(allFeedback)
      } catch (error) {
        console.error("Error fetching feedback:", error)
      } finally {
        setIsLoading(false)
      }
    }

    if (userId) {
      fetchFeedback()
    }
  }, [userId])

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    )
  }

  if (feedback.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <MessageSquare className="h-12 w-12 text-gray-300 mb-4" />
        <h3 className="text-xl font-medium text-gray-700 mb-2">No Feedback Found</h3>
        <p className="text-gray-500 text-center mb-6">You haven't provided any feedback yet.</p>
        <Button>Explore Events</Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {feedback.map((item) => (
        <Card key={item.id} className="overflow-hidden hover:shadow-md transition-shadow">
    <CardContent className="p-4">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-medium">
            {item.event ? item.event.titre : "App Feedback"}
          </h3>
          <p className="text-sm text-gray-500">{formatDate(item.createdAt)}</p>
        </div>
        <div className="flex flex-col items-end">
          <div className="flex">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-5 w-5 ${
                  star <= item.rating ? "fill-purple-600 text-purple-600" : "text-gray-300"
                }`}
              />
            ))}
          </div>
          <p className="mt-1 text-xs text-purple-600 font-medium">
            {item.rating === 1 && "Poor"}
            {item.rating === 2 && "Fair"}
            {item.rating === 3 && "Good"}
            {item.rating === 4 && "Very Good"}
            {item.rating === 5 && "Excellent"}
          </p>
        </div>
      </div>

      <p className="text-gray-700">{item.message}</p>
    </CardContent>
  </Card>
      ))}
    </div>
  )
}
