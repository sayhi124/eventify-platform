"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import FeedbackService from "@/services/feedback-service"
import AuthService from "@/services/auth-service"
import toast, { Toaster } from 'react-hot-toast';
import { AdminResponseSimulator } from "./admin-response-simulator"

export function FeedbackForm() {
  const [rating, setRating] = useState<number>(0)
  const [hoveredRating, setHoveredRating] = useState<number>(0)
  const [message, setMessage] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [lastCheckedTime, setLastCheckedTime] = useState<number>(Date.now())
  // const { toast } = useToast()

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await AuthService.getCurrentUser()
        setCurrentUser(user)
      } catch (error) {
        console.error("Error fetching user:", error)
      }
    }

    fetchUser()
  }, [])

  const handleRatingClick = (selectedRating: number) => {
    setRating(selectedRating)
  }

  const handleRatingHover = (hoveredRating: number) => {
    setHoveredRating(hoveredRating)
  }

  const handleRatingLeave = () => {
    setHoveredRating(0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!currentUser) {
      toast({
        title: "Error",
        description: "You must be logged in to submit feedback",
        variant: "destructive",
      })
      return
    }

    if (rating === 0) {
      toast({
        title: "Error",
        description: "Please select a rating before submitting",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      await FeedbackService.submitFeedback(currentUser.id, rating, message)
      
      // // Make toast more prominent
      // toast({
      //   title: "Feedback Submitted",
      //   description: "Thank you for your feedback!",
      //   variant: "default",
      //   duration: 5000, // Show for 5 seconds
      // })
      toast.success('Feedback Submitted')

      // Only reset message, keep the rating so users can submit multiple feedbacks
      setMessage("")
    } catch (error: any) {
      console.error("Error submitting feedback:", error)

      // toast({
      //   title: "Error",
      //   description: error.response?.data?.message || "Failed to submit feedback. Please try again.",
      //   variant: "destructive",
      //   duration: 5000, // Show for 5 seconds
      // })
      toast.error("This didn't work.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const checkForResponses = async () => {
    if (!currentUser) return

    try {
      const feedbackWithNewResponses = await FeedbackService.checkForNewResponses(currentUser.id, lastCheckedTime)

      // Show toast for each new response
      feedbackWithNewResponses.forEach((feedback) => {
        if (feedback.response) {
        //   toast({
        //     title: "Feedback Response",
        //     description: `Your feedback has received a response: "${feedback.response.responseText.substring(0, 50)}${feedback.response.responseText.length > 50 ? "..." : ""}"`,
        //     duration: 5000, // Show for 5 seconds
        //   })
        toast.error("This didn't work.")
        }
        
      })

      // Update last checked time
      setLastCheckedTime(Date.now())
    } catch (error) {
      console.error("Error checking for feedback responses:", error)
    }
  }

  // Check for responses periodically
  useEffect(() => {
    if (!currentUser) return

    // Check immediately on component mount
    checkForResponses()

    // Then check every minute
    const interval = setInterval(checkForResponses, 60000)

    return () => clearInterval(interval)
  }, [currentUser])

  return (
    <>
      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-xl font-bold text-center mb-6">Rate Your Experience</h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Star Rating */}
          <div className="flex flex-col items-center">
            <p className="text-sm text-gray-500 mb-2">How would you rate our platform?</p>
            <div className="flex space-x-2" onMouseLeave={handleRatingLeave}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleRatingClick(star)}
                  onMouseEnter={() => handleRatingHover(star)}
                  className="focus:outline-none transition-transform hover:scale-110"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= (hoveredRating || rating) ? "text-purple-600 fill-purple-600" : "text-gray-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm font-medium">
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

          {/* Feedback Message */}
          <div>
            <label htmlFor="feedback-message" className="block text-sm font-medium text-gray-700 mb-1">
              Your Feedback
            </label>
            <Textarea
              id="feedback-message"
              placeholder="Tell us what you think about our platform..."
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 500))}
              className="min-h-[100px]"
              maxLength={500}
            />
            <p className="mt-1 text-sm text-gray-500 text-right">
              {500 - message.length} characters remaining
            </p>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-[#8a2be2] to-[#9932cc] hover:opacity-90 text-white"
            disabled={isSubmitting || rating === 0}
          >
            {isSubmitting ? (
              <>
                <span className="mr-2">Submitting</span>
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              </>
            ) : (
              "Submit Feedback"
            )}
          </Button>
        </form>
      </div>
      {/* Add this line to ensure the Toaster is rendered */}
      <Toaster />

      {/* Add simulator for testing - remove in production */}
      {/* {process.env.NODE_ENV !== "production" && currentUser && ( */}
        {/* <AdminResponseSimulator userId={currentUser.id} feedbackId={1} /> */}
      {/* )} */}
    </>
  )
}
