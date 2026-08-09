"use client"

import { useEffect, useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Star } from "lucide-react"

export default function FeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [userImages, setUserImages] = useState<{ [userId: number]: string | null }>({})

  useEffect(() => {
    fetchFeedbacks()
  }, [])

  useEffect(() => {
    // Fetch profile images for all users in feedbacks
    if (feedbacks.length > 0) {
      feedbacks.forEach(async (feedback) => {
        const user = feedback.user
        if (user && user.id && !userImages[user.id]) {
          try {
            const imgRes = await fetch(`http://localhost:9090/event/api/images/GetProfileImage/${user.id}`, {
              headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            })
            if (imgRes.ok) {
              const blob = await imgRes.blob()
              setUserImages(prev => ({ ...prev, [user.id]: URL.createObjectURL(blob) }))
            } else {
              setUserImages(prev => ({ ...prev, [user.id]: null }))
            }
          } catch {
            setUserImages(prev => ({ ...prev, [user.id]: null }))
          }
        }
      })
    }
  }, [feedbacks])

  const fetchFeedbacks = async () => {
    setLoading(true)
    try {
      const res = await fetch("http://localhost:9090/event/api/feedback/all", {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      if (!res.ok) throw new Error("Failed to fetch feedback")
      const data = await res.json()
      setFeedbacks(Array.isArray(data) ? data.filter(fb => !fb.event) : [])
    } catch {
      setFeedbacks([])
    } finally {
      setLoading(false)
    }
  }

  function formatDate(dateStr: string) {
    if (!dateStr) return "-"
    const d = new Date(dateStr)
    return d.toLocaleDateString()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <div className="w-10 h-10 mr-2 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
          <Star className="h-5 w-5 text-white" />
        </div>
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-purple-800">
          App Feedback
        </h1>
      </div>

      <div className="border rounded-lg shadow-lg bg-white max-h-[600px] overflow-y-auto custom-scrollbar">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="py-4 px-4 text-base">User</TableHead>
              <TableHead className="py-4 px-4 text-base">Rating</TableHead>
              <TableHead className="py-4 px-4 text-base">Message</TableHead>
              <TableHead className="py-4 px-4 text-base">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">
                  <div className="flex justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-600"></div>
                  </div>
                </TableCell>
              </TableRow>
            ) : feedbacks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                  No app feedback found
                </TableCell>
              </TableRow>
            ) : (
              feedbacks.map((feedback) => (
                <TableRow key={feedback.id} className="hover:bg-gray-50 transition-colors group">
                  <TableCell className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      {feedback.user?.id && userImages[feedback.user.id] !== undefined ? (
                        userImages[feedback.user.id] ? (
                          <img
                            src={userImages[feedback.user.id]}
                            alt={feedback.user.name}
                            className="w-8 h-8 rounded-full object-cover border border-gray-200"
                          />
                        ) : (
                          <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
                            <span className="text-white font-medium">
                              {feedback.user?.name?.charAt(0).toUpperCase() || '?'}
                            </span>
                          </div>
                        )
                      ) : (
                        <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
                          <span className="text-white font-medium">
                            {feedback.user?.name?.charAt(0).toUpperCase() || '?'}
                          </span>
                        </div>
                      )}
                      <span className="text-gray-900 font-medium">{feedback.user?.name || '-'}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-3 px-4">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${star <= feedback.rating ? "fill-purple-600 text-purple-600" : "text-gray-300"}`}
                        />
                      ))}
                      <span className="ml-2 text-sm text-purple-600 font-medium">
                        {feedback.rating === 1 && "Poor"}
                        {feedback.rating === 2 && "Fair"}
                        {feedback.rating === 3 && "Good"}
                        {feedback.rating === 4 && "Very Good"}
                        {feedback.rating === 5 && "Excellent"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="py-3 px-4 text-gray-700">{feedback.message}</TableCell>
                  <TableCell className="py-3 px-4 text-gray-600">{formatDate(feedback.createdAt)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
} 