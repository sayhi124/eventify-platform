"use client"

import { useEffect, useState } from "react"
import { Users, Loader2, Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { format } from "date-fns"
import apiClient from "@/services/api-client"

interface Group {
  id: number
  name: string
  creationDate: string
  members: any[]
  event?: {
    id: number
    titre: string
  }
}

interface UserGroupsProps {
  userId: number
  onGroupsLoaded?: (count: number) => void
}

export function UserGroups({ userId, onGroupsLoaded }: UserGroupsProps) {
  const [groups, setGroups] = useState<Group[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchGroups = async () => {
      setIsLoading(true)
      try {
        const response = await apiClient.get<Group[]>(`/groups/${userId}/groups`)
        setGroups(response.data)
        if (onGroupsLoaded) {
          onGroupsLoaded(response.data.length)
        }
      } catch (error) {
        console.error("Error fetching groups:", error)
        setGroups([])
        if (onGroupsLoaded) {
          onGroupsLoaded(0)
        }
      } finally {
        setIsLoading(false)
      }
    }

    if (userId) {
      fetchGroups()
    }
  }, [userId, onGroupsLoaded])

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    )
  }

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <Users className="h-12 w-12 text-gray-300 mb-4" />
        <h3 className="text-xl font-medium text-gray-700 mb-2">No Groups Found</h3>
        <p className="text-gray-500 text-center mb-6">You are not a member of any groups yet.</p>
        <Button>Explore Groups</Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <Card key={group.id} className="overflow-hidden hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-medium">{group.name}</h3>
                {group.event && <p className="text-sm text-purple-600">Event: {group.event.titre}</p>}
              </div>
              <div className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                {group.members.length} members
              </div>
            </div>
            <div className="flex items-center text-gray-500 text-xs mt-2">
              <Calendar className="h-3 w-3 mr-1" />
              <span>Created {format(new Date(group.creationDate), "MMMM d, yyyy")}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
