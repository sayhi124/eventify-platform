"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import FeedbackService, { type Feedback } from "@/services/feedback-service"
import AuthService from "@/services/auth-service"

interface FeedbackResponseFormProps {
  feedback: Feedback
  onResponseSubmitted: () => void
}

export function FeedbackResponseForm({ feedback, onResponseSubmitted }: FeedbackResponseFormProps) {
  const [responseText, setResponseText] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!responseText.trim()) {
      toast({
        title: "Error",
        description: "Please enter a response",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      // Get current admin user
      const currentUser = await AuthService.getCurrentUser()

      if (!currentUser) {
        throw new Error("You must be logged in to respond to feedback")
      }

      // Check if user has admin role
      const isAdmin = await AuthService.hasRole("ADMIN")

      if (!isAdmin) {
        throw new Error("You don't have permission to respond to feedback")
      }

      // Submit response
      await FeedbackService.respondToFeedback(feedback.id, responseText, currentUser.id)

      toast({
        title: "Response Submitted",
        description: "Your response has been sent to the user",
      })

      // Clear form and notify parent component
      setResponseText("")
      onResponseSubmitted()
    } catch (error: any) {
      console.error("Error responding to feedback:", error)

      toast({
        title: "Error",
        description: error.message || "Failed to submit response. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="response" className="block text-sm font-medium text-gray-700 mb-1">
          Your Response
        </label>
        <Textarea
          id="response"
          value={responseText}
          onChange={(e) => setResponseText(e.target.value)}
          placeholder="Enter your response to this feedback..."
          className="min-h-[100px]"
          disabled={isSubmitting}
        />
      </div>

      <Button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <span className="mr-2">Sending</span>
            <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          </>
        ) : (
          "Send Response"
        )}
      </Button>
    </form>
  )
}
