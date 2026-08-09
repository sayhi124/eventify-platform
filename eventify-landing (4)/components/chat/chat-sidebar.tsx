"use client"

import { useState, useEffect } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import ChatService, { type Group } from "@/services/chat-service"
import { formatDistanceToNow } from "date-fns"

interface ChatSidebarProps {
  userId: number
  onGroupSelect: (group: Group) => void
  selectedGroupId?: number
}

export function ChatSidebar({ userId, onGroupSelect, selectedGroupId }: ChatSidebarProps) {
  const [groups, setGroups] = useState<Group[]>([])
  const [filteredGroups, setFilteredGroups] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("messages")

  useEffect(() => {
    const fetchGroups = async () => {
      setIsLoading(true)
      try {
        const userGroups = await ChatService.getUserGroups(userId)
        // Sort groups by creation date in descending order (newest first)
        const sortedGroups = userGroups.sort((a, b) => 
          new Date(b.creationDate).getTime() - new Date(a.creationDate).getTime()
        )
        setGroups(sortedGroups)
        setFilteredGroups(sortedGroups)
      } catch (error) {
        console.error("Error fetching groups:", error)
      } finally {
        setIsLoading(false)
      }
    }

    if (userId) {
      fetchGroups()
    }
  }, [userId])

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredGroups(groups)
    } else {
      const query = searchQuery.toLowerCase()
      setFilteredGroups(
        groups.filter(
          (group) =>
            group.name.toLowerCase().includes(query) ||
            group.members.some((member) => member.name.toLowerCase().includes(query)),
        ),
      )
    }
  }, [searchQuery, groups])

  const formatDate = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true })
    } catch (error) {
      return "recently"
    }
  }

  return (
    <div className="w-full h-full flex flex-col bg-white overflow-hidden">
      <div className="p-4 border-b">
        <div className="relative">
          <Input
            type="text"
            placeholder="Search in Messenger"
            className="pl-9 pr-4 py-2 w-full rounded-full border-gray-300 focus:border-purple-500 focus:ring-purple-500"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        </div>
      </div>

      <Tabs defaultValue="messages" value={activeTab} onValueChange={setActiveTab} className="flex-1">
        <TabsList className="grid w-full grid-cols-2 bg-transparent p-0 border-b">
          <TabsTrigger
            value="messages"
            className="data-[state=active]:border-b-2 data-[state=active]:border-purple-600 data-[state=active]:text-purple-600 data-[state=active]:shadow-none rounded-none py-3"
          >
            Messages
          </TabsTrigger>
          <TabsTrigger
            value="communities"
            className="data-[state=active]:border-b-2 data-[state=active]:border-purple-600 data-[state=active]:text-purple-600 data-[state=active]:shadow-none rounded-none py-3"
          >
            Communities
          </TabsTrigger>
        </TabsList>

        <div className="overflow-y-auto flex-1">
          {isLoading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              {searchQuery ? "No groups match your search" : "No groups found"}
            </div>
          ) : (
            <div>
              {filteredGroups.map((group) => (
                <div
                  key={group.id}
                  className={`p-3 cursor-pointer transition-colors ${
                    selectedGroupId === group.id
                      ? "bg-purple-50 border-l-4 border-purple-600"
                      : "hover:bg-gray-50 border-l-4 border-transparent"
                  }`}
                  onClick={() => onGroupSelect(group)}
                >
                  <div className="flex items-center mb-2">
                    <Avatar className="h-12 w-12 mr-3">
                      <AvatarFallback
                        className={`${
                          selectedGroupId === group.id
                            ? "bg-purple-200 text-purple-800"
                            : "bg-purple-100 text-purple-700"
                        }`}
                      >
                        {group.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <h3
                          className={`font-medium truncate ${
                            selectedGroupId === group.id ? "text-purple-700" : "text-gray-800"
                          }`}
                        >
                          {group.name}
                        </h3>
                        <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                          {formatDate(group.creationDate)}
                        </span>
                      </div>
                      <p
                        className={`text-sm truncate ${
                          selectedGroupId === group.id ? "text-purple-600" : "text-gray-500"
                        }`}
                      >
                        {group.members.length} members
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Tabs>
    </div>
  )
}
