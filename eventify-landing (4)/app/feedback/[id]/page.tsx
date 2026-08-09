"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/components/ui/use-toast"
import DashboardNavbar from "@/components/dashboard-navbar"
import FeedbackService, { type Feedback } from "@/services/feedback-service"
import AuthService from "@/services/auth-service"
import { formatDistanceToNow } from "date-fns"

export default function FeedbackDetailPage() {
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()

  const feedbackId = Number(params.id)

  useEffect(() => {
    const checkAuth = async () => {
      if (!AuthService.isAuthenticated()) {
        router.push("/")
        return
      }

      // Check if user is admin
      const adminStatus = await AuthService.hasRole("ADMIN")
      setIsAdmin(adminStatus)
    }

    checkAuth()
  }, [router])

  useEffect(() => {
    const fetchFeedback = async () => {
      if (isNaN(feedbackId)) {
        router.push("/dashboard")
        return
      }

      setIsLoading(true)

      try {
        const data = await FeedbackService.getFeedbackById(feedbackId)

        if (!data) {
          toast({
            title: "Error",
            description: "Feedback not found",
            variant: "destructive",
          })
          router.push("/dashboard")
          return
        }

        setFeedback(data)
      } catch (error) {
        console.error("Error fetching feedback:", error)
        toast({
          title: "Error",
          description: "Failed to load feedback details",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchFeedback()
  }, [feedbackId, router, toast])

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true })
    } catch (error) {
      return "some time ago"
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNavbar />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <Button variant="ghost" className="mb-6 flex items-center text-gray-600" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            {isLoading ? (
              <div className="p-8 flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
              </div>
            ) : feedback ? (
              <div className="p-6">
                <h1 className="text-2xl font-bold mb-2">Feedback Details</h1>
                <p className="text-gray-500 mb-6">Submitted {formatDate(feedback.created)}</p>

                <div className="mb-6">
                  <h2 className="text-lg font-medium mb-2">Rating</h2>
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-6 w-6 ${
                          star <= feedback.rating ? "text-purple-600 fill-purple-600" : "text-gray-300"
                        }`}
                      />
                    ))}
                    <span className="ml-2 text-gray-700">{feedback.rating}/5</span>
                  </div>
                </div>

                <div className="mb-6">
                  <h2 className="text-lg font-medium mb-2">Feedback Message</h2>
                  <p className="text-gray-700 bg-gray-50 p-4 rounded-md">{feedback.message || "No message provided"}</p>
                </div>

                {feedback.response && (
                  <>
                    <Separator className="my-6" />

                    <div>
                      <h2 className="text-lg font-medium mb-2">Response</h2>
                      <div className="bg-purple-50 p-4 rounded-md">
                        <p className="text-gray-700">{feedback.response.responseText}</p>
                        <p className="text-sm text-gray-500 mt-2">
                          Responded {formatDate(feedback.response.respondedAt)}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="p-8 text-center">
                <p className="text-gray-500">Feedback not found</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
