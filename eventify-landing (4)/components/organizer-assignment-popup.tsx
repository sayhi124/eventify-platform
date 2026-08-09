"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Loader2, UserPlus, X, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import type { Organizer } from "@/services/principal-service"

interface OrganizerAssignmentPopupProps {
  eventId: number
  eventTitle: string
  availableOrganizers: Organizer[]
  isLoading: boolean
  isProcessing: boolean
  processingOrganizerId: number | null
  onAssign: (eventId: number, organizerId: number) => void
  onClose: () => void
  isOpen: boolean
}

export function OrganizerAssignmentPopup({
  eventId,
  eventTitle,
  availableOrganizers,
  isLoading,
  isProcessing,
  processingOrganizerId,
  onAssign,
  onClose,
  isOpen,
}: OrganizerAssignmentPopupProps) {
  const [searchTerm, setSearchTerm] = useState("")

  // Filter organizers based on search term
  const filteredOrganizers = availableOrganizers.filter(
    (organizer) =>
      organizer.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      organizer.user_email.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }

    if (isOpen) {
      window.addEventListener("keydown", handleEscape)
    }

    return () => {
      window.removeEventListener("keydown", handleEscape)
    }
  }, [isOpen, onClose])

  // Don't render anything if not open
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-xl font-semibold text-purple-900">Assign Organizer</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 focus:outline-none" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 border-b">
          <p className="text-gray-600 mb-2">
            Event: <span className="font-medium text-gray-800">{eventTitle}</span>
          </p>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search organizers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="h-6 w-6 animate-spin text-purple-600 mr-2" />
              <span className="text-gray-600">Loading organizers...</span>
            </div>
          ) : filteredOrganizers.length === 0 ? (
            <div className="p-6 text-center">
              <UserPlus className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500">
                {searchTerm ? "No organizers match your search." : "No available organizers to assign to this event."}
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[300px]">
              <div className="p-4 space-y-3">
                {filteredOrganizers.map((organizer) => (
                  <div
                    key={organizer.id}
                    className="flex items-center justify-between p-3 rounded-md hover:bg-gray-50 border border-gray-100"
                  >
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={organizer.user_profileImage || undefined} alt={organizer.user_name} />
                        <AvatarFallback>{organizer.user_name.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-gray-800">{organizer.user_name}</p>
                        <p className="text-xs text-gray-500">{organizer.user_email}</p>
                        <p className="text-xs text-gray-400">Phone: {organizer.phoneNumber}</p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-700"
                      onClick={() => onAssign(eventId, organizer.id)}
                      disabled={isProcessing && processingOrganizerId === organizer.id}
                    >
                      {isProcessing && processingOrganizerId === organizer.id ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      ) : (
                        <UserPlus className="h-4 w-4 mr-1" />
                      )}
                      Assign
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        <div className="p-4 border-t flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  )
}
