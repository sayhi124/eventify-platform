import Image from "next/image"
import Link from "next/link"
import { Calendar, MapPin } from "lucide-react"
import { formatDistanceToNow, isPast } from "date-fns"
import { Badge } from "@/components/ui/badge"

interface EventImage {
  id: number
  name: string
  type: string
  data: string
}

interface Event {
  id: number
  titre: string
  date: string
  lieu: string
  description: string
  statut: string
  eventImages?: EventImage[]
  Organizer?: {
    id: number
    organizationName: string
    phoneNumber: string
    isPrimary: boolean
    user_name: string
    user_email: string
  }
}

interface EventCardProps {
  event: Event
}

export function EventCard({ event }: EventCardProps) {
  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return formatDistanceToNow(date, { addSuffix: true })
    } catch (error) {
      return "Date TBA"
    }
  }

  // Check if event date has passed
  const isEventPassed = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return isPast(date)
    } catch (error) {
      return false
    }
  }

  // Get image URL from event
  const getImageUrl = () => {
    if (event.eventImages && event.eventImages.length > 0 && event.eventImages[0].data) {
      return `data:${event.eventImages[0].type};base64,${event.eventImages[0].data}`
    }
    return `/placeholder.svg?height=200&width=300&query=event`
  }

  const eventPassed = isEventPassed(event.date)

  return (
    <Link href={`/events/${event.id}`}>
      <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
        <div className="relative h-32">
          <Image src={getImageUrl() || "/placeholder.svg"} alt={event.titre || "Event"} fill className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
          <div className="absolute bottom-2 left-2 right-2">
            <h3 className="text-white font-bold truncate">{event.titre}</h3>
          </div>
        </div>
        <div className="p-3">
          <div className="flex items-center text-gray-600 text-sm mb-1">
            <Calendar className="h-3.5 w-3.5 mr-1 flex-shrink-0" />
            <span>{formatDate(event.date)}</span>
          </div>
          <div className="flex items-center text-gray-600 text-sm">
            <MapPin className="h-3.5 w-3.5 mr-1 flex-shrink-0" />
            <span className="truncate">{event.lieu}</span>
          </div>
        </div>
        <div className="px-3 pb-3">
          <Badge variant={eventPassed ? "destructive" : "default"} className="bg-opacity-10">
            {eventPassed ? "Event Ended" : "Upcoming Event"}
          </Badge>
        </div>
      </div>
    </Link>
  )
}

