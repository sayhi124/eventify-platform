"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"

// This is just for testing - in a real app, this would be part of an admin interface
export function AdminResponseSimulator({ feedbackId = 1, userId = 1 }) {
  const [responseText, setResponseText] = useState("")
  const { toast } = useToast()

  const simulateResponse = () => {
    if (!responseText.trim()) return

    // In a real app, this would call an API to save the response
    // For testing, we'll just simulate the response by storing it in localStorage

    const mockResponse = {
      id: Math.floor(Math.random() * 1000),
      feedbackId,
      responseText,
      respondedBy: 999, // Admin ID
      respondedAt: new Date().toISOString(),
    }

    // Store in localStorage to simulate database
    const storageKey = `feedback_${userId}_${feedbackId}`
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        id: feedbackId,
        userId,
        rating: 5,
        message: "This is a test feedback",
        created: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
        response: mockResponse,
      }),
    )

    // Show confirmation
    toast({
      title: "Response Simulated",
      description: "The response has been saved. The user will see a notification on their next check.",
    })

    // Clear the input
    setResponseText("")
  }

  return (
    <div className="p-4 border border-dashed border-gray-300 rounded-md mt-4">
      <h3 className="text-sm font-medium text-gray-500 mb-2">Admin Response Simulator (Testing Only)</h3>
      <Textarea
        value={responseText}
        onChange={(e) => setResponseText(e.target.value)}
        placeholder="Enter a response to test notifications..."
        className="mb-2 text-sm"
      />
      <Button onClick={simulateResponse} variant="outline" size="sm" className="text-xs">
        Simulate Response
      </Button>
    </div>
  )
}
