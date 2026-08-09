"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import {
  X,
  Minimize,
  Maximize,
  Info,
  Send,
  Smile,
  Plus,
  Search,
  Paperclip,
  ImageIcon,
  ThumbsUp,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  XCircle,
} from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import ChatService, { type Group, type Message, type User } from "@/services/chat-service"
import { formatDistanceToNow } from "date-fns"
import { ProfileImage } from "@/components/profile-image"

interface ChatWindowProps {
  group: Group
  currentUser: User
  onClose?: () => void
  onMinimize?: () => void
  fullPage?: boolean
}

// Fallback empty arrays for safety
const emptyArray: any[] = []

// Common emoji categories
const emojiCategories = {
  recent: ["👍", "❤️", "😂", "🎉", "👏", "🔥", "😍", "🙏"],
  smileys: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘"],
  gestures: ["👋", "👌", "👍", "👎", "👏", "🙌", "👐", "🤲", "🤝", "✌️", "🤞", "🤟", "🤘", "👆", "👉", "👈", "👇"],
  symbols: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟"],
}

export function ChatWindow({ group, currentUser, onClose, onMinimize, fullPage = false }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isInfoOpen, setIsInfoOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  // Search state
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<number[]>([]) // Array of message IDs that match the search
  const [currentSearchIndex, setCurrentSearchIndex] = useState(0)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [reactionPickerState, setReactionPickerState] = useState<{ open: boolean; messageId: number | null }>({
    open: false,
    messageId: null,
  })

  // Ensure group and members are defined
  const safeGroup = group || { id: 0, name: "Loading...", creationDate: new Date().toISOString(), members: [] }
  const safeMembers = safeGroup.members || emptyArray

  useEffect(() => {
    const fetchMessages = async () => {
      setIsLoading(true)
      try {
        const groupMessages = await ChatService.getGroupMessages(safeGroup.id)
        // Ensure all messages have a reactions array
        const safeMessages = groupMessages.map((msg) => ({
          ...msg,
          reactions: msg.reactions || [],
        }))
        setMessages(safeMessages)
      } catch (error) {
        console.error(`Error fetching messages for group ${safeGroup.id}:`, error)
        setMessages([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchMessages()

    // Poll for new messages every 10 seconds
    const interval = setInterval(fetchMessages, 10000)
    return () => clearInterval(interval)
  }, [safeGroup.id])

  useEffect(() => {
    // Scroll to bottom when messages change
    scrollToBottom()
  }, [messages])

  // Effect for search functionality
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setSearchResults([])
      return
    }

    const query = searchQuery.toLowerCase()
    const results = messages.filter((msg) => msg.content.toLowerCase().includes(query)).map((msg) => msg.id)

    setSearchResults(results)
    setCurrentSearchIndex(results.length > 0 ? 0 : -1)

    // Scroll to the first result if there are any
    if (results.length > 0) {
      scrollToSearchResult(results[0])
    }
  }, [searchQuery, messages])

  // Focus search input when search is opened
  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [isSearchOpen])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" , block: "end" })
  }

  const scrollToSearchResult = (messageId: number) => {
    if (!messagesContainerRef.current) return

    const messageElement = document.getElementById(`message-${messageId}`)
    if (messageElement) {
      messageElement.scrollIntoView({ behavior: "smooth", block: "center" })
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return

    try {
      const sentMessage = await ChatService.sendMessage(safeGroup.id, currentUser.id, newMessage)
      // Ensure the sent message has a reactions array
      const safeMessage = {
        ...sentMessage,
        reactions: sentMessage.reactions || [],
      }
      setMessages([...messages, safeMessage])
      setNewMessage("")
    } catch (error) {
      console.error("Error sending message:", error)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const toggleMinimize = () => {
    if (onMinimize) {
      setIsMinimized(!isMinimized)
      onMinimize()
    }
  }

  const formatMessageDate = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true })
    } catch (error) {
      return "just now"
    }
  }

  const handleAddReaction = async (messageId: number, emoji: string) => {
    try {
      const updatedReactions = await ChatService.addReaction(messageId, currentUser.id, emoji)

      // Update the message with new reactions
      setMessages(messages.map((msg) => (msg.id === messageId ? { ...msg, reactions: updatedReactions || [] } : msg)))
    } catch (error) {
      console.error("Error adding reaction:", error)
    }
  }

  const handleRemoveReaction = async (messageId: number, emoji: string) => {
    try {
      const updatedReactions = await ChatService.removeReaction(messageId, currentUser.id, emoji)

      // Update the message with new reactions
      setMessages(messages.map((msg) => (msg.id === messageId ? { ...msg, reactions: updatedReactions || [] } : msg)))
    } catch (error) {
      console.error("Error removing reaction:", error)
    }
  }

  const toggleReaction = (messageId: number, emoji: string) => {
    const message = messages.find((m) => m.id === messageId)
    if (!message) return

    const existingReaction = (message.reactions || []).find((r) => r.emoji === emoji)
    const userHasReacted = existingReaction?.users?.some((u) => u.id === currentUser.id)

    if (userHasReacted) {
      handleRemoveReaction(messageId, emoji)
    } else {
      handleAddReaction(messageId, emoji)
    }
  }

  const openReactionPicker = (messageId: number) => {
    setReactionPickerState({ open: true, messageId })
  }

  const closeReactionPicker = () => {
    setReactionPickerState({ open: false, messageId: null })
  }

  const addEmojiToMessage = (emoji: string) => {
    setNewMessage(newMessage + emoji)
    setEmojiPickerOpen(false)
  }

  // Search functions
  const toggleSearch = () => {
    setIsSearchOpen(!isSearchOpen)
    if (!isSearchOpen) {
      setSearchQuery("")
      setSearchResults([])
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
  }

  const navigateToNextSearchResult = () => {
    if (searchResults.length === 0) return

    const nextIndex = (currentSearchIndex + 1) % searchResults.length
    setCurrentSearchIndex(nextIndex)
    scrollToSearchResult(searchResults[nextIndex])
  }

  const navigateToPreviousSearchResult = () => {
    if (searchResults.length === 0) return

    const prevIndex = (currentSearchIndex - 1 + searchResults.length) % searchResults.length
    setCurrentSearchIndex(prevIndex)
    scrollToSearchResult(searchResults[prevIndex])
  }

  const clearSearch = () => {
    setSearchQuery("")
    setSearchResults([])
    setCurrentSearchIndex(-1)
  }

  // Highlight search matches in message content
  const highlightSearchMatches = (content: string) => {
    if (!searchQuery.trim()) return content

    const parts = content.split(new RegExp(`(${searchQuery})`, "gi"))

    return parts.map((part, i) =>
      part.toLowerCase() === searchQuery.toLowerCase() ? (
        <mark key={i} className="bg-yellow-200 px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      ),
    )
  }

  // Render the emoji picker
  const renderEmojiPicker = () => {
    return (
      <div className="bg-white rounded-lg shadow-lg p-3 max-h-[300px] overflow-y-auto">
        <Tabs defaultValue="recent">
          <TabsList className="mb-2">
            <TabsTrigger value="recent" className="text-xs">
              Recent
            </TabsTrigger>
            <TabsTrigger value="smileys" className="text-xs">
              Smileys
            </TabsTrigger>
            <TabsTrigger value="gestures" className="text-xs">
              Gestures
            </TabsTrigger>
            <TabsTrigger value="symbols" className="text-xs">
              Symbols
            </TabsTrigger>
          </TabsList>

          <TabsContent value="recent" className="mt-0">
            <div className="grid grid-cols-8 gap-1">
              {emojiCategories.recent.map((emoji) => (
                <button
                  key={emoji}
                  className="text-xl p-1 hover:bg-gray-100 rounded"
                  onClick={() => addEmojiToMessage(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="smileys" className="mt-0">
            <div className="grid grid-cols-8 gap-1">
              {emojiCategories.smileys.map((emoji) => (
                <button
                  key={emoji}
                  className="text-xl p-1 hover:bg-gray-100 rounded"
                  onClick={() => addEmojiToMessage(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="gestures" className="mt-0">
            <div className="grid grid-cols-8 gap-1">
              {emojiCategories.gestures.map((emoji) => (
                <button
                  key={emoji}
                  className="text-xl p-1 hover:bg-gray-100 rounded"
                  onClick={() => addEmojiToMessage(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="symbols" className="mt-0">
            <div className="grid grid-cols-8 gap-1">
              {emojiCategories.symbols.map((emoji) => (
                <button
                  key={emoji}
                  className="text-xl p-1 hover:bg-gray-100 rounded"
                  onClick={() => addEmojiToMessage(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    )
  }

  // Simple reaction picker component
  const ReactionPicker = ({
    onEmojiSelect,
    onClose,
  }: { onEmojiSelect: (emoji: string) => void; onClose: () => void }) => {
    return (
      <div className="bg-white rounded-lg shadow-lg p-2 z-50">
        <div className="flex flex-wrap gap-1 max-w-[200px]">
          {emojiCategories.recent.map((emoji) => (
            <button
              key={emoji}
              className="text-xl p-1 hover:bg-gray-100 rounded"
              onClick={() => {
                onEmojiSelect(emoji)
                onClose()
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    )
  }

  // Search component
  const SearchBar = () => {
    return (
      <div className="p-2 border-b bg-white">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Input
              ref={searchInputRef}
              type="text"
              placeholder="Search in conversation..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="pl-9 pr-4 py-2 w-full rounded-md border-gray-300 focus:border-purple-500 focus:ring-purple-500"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <XCircle className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={navigateToPreviousSearchResult}
              disabled={searchResults.length === 0}
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={navigateToNextSearchResult}
              disabled={searchResults.length === 0}
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
            <span className="text-sm text-gray-500 min-w-[80px] text-center">
              {searchResults.length > 0
                ? `${currentSearchIndex + 1} of ${searchResults.length}`
                : searchQuery
                  ? "No results"
                  : ""}
            </span>
          </div>

          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleSearch}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    )
  }

  // Group info component that shows at the top
  const GroupInfoHeader = () => {
    return (
      <div className="p-4 bg-white border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Avatar className="h-12 w-12 mr-3">
              <AvatarFallback className="bg-purple-100 text-purple-800 text-lg">
                {safeGroup.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-bold text-lg">{safeGroup.name}</h3>
              <div className="flex items-center text-sm text-gray-500">
                <span>{safeMembers.length} members</span>
                <span className="mx-2">•</span>
                <span>Created {formatMessageDate(safeGroup.creationDate)}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" className="flex items-center gap-1" onClick={toggleSearch}>
              <Search className="h-4 w-4" />
              <span>Search</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setIsInfoOpen(!isInfoOpen)}>
              <Info className="h-4 w-4 mr-1" />
              <span>{isInfoOpen ? "Hide Info" : "Group Info"}</span>
            </Button>
          </div>
        </div>

        {isInfoOpen && (
          <div className="mt-4 pt-4 border-t">
            <Collapsible defaultOpen>
              <CollapsibleTrigger className="flex items-center justify-between w-full text-left font-medium text-purple-700 mb-2">
                <span>Members ({safeMembers.length})</span>
                <ChevronDown className="h-4 w-4" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mb-4">
                  {safeMembers.map((member) => (
                    <div key={member?.id || "unknown"} className="flex items-center p-2 rounded-lg hover:bg-gray-50">
                      <Avatar className="h-8 w-8 mr-2">
                        <AvatarFallback className="text-xs bg-purple-100 text-purple-800">
                          {(member?.name || "U").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <span className={`text-sm truncate ${member?.id === currentUser.id ? "font-medium" : ""}`}>
                          {member?.name || "Unknown"}
                          {member?.id === currentUser.id && " (You)"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>

            <Collapsible>
              <CollapsibleTrigger className="flex items-center justify-between w-full text-left font-medium text-purple-700 mb-2 mt-4">
                <span>Shared Media</span>
                <ChevronDown className="h-4 w-4" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="grid grid-cols-4 gap-2 mb-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="aspect-square bg-gray-100 rounded-md"></div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>

            <Collapsible>
              <CollapsibleTrigger className="flex items-center justify-between w-full text-left font-medium text-purple-700 mb-2 mt-4">
                <span>Shared Files</span>
                <ChevronDown className="h-4 w-4" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="space-y-2 mb-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="flex items-center p-2 bg-gray-50 rounded-md">
                      <div className="h-8 w-8 bg-gray-200 rounded-md flex items-center justify-center mr-2">
                        <Paperclip className="h-4 w-4 text-gray-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">Document-{i}.pdf</p>
                        <p className="text-xs text-gray-500">2.4 MB</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}
      </div>
    )
  }

  // For full page view
  if (fullPage) {
    return (
      <div className="flex flex-col h-[calc(100vh-64px)] bg-white">
        {/* Group info header */}
        <GroupInfoHeader />

        {/* Search bar */}
        {isSearchOpen && <SearchBar />}

        {/* Messages area */}
        <div
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto p-4"
        >
          {isLoading ? (
            <div className="flex justify-center items-center h-full">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <p>No messages yet</p>
              <p className="text-sm">Be the first to send a message!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message, index) => {
                // Ensure message has all required properties
                const safeMessage = {
                  ...message,
                  sender: message.sender || { id: 0, name: "Unknown", email: "" },
                  reactions: message.reactions || [],
                }

                const isCurrentUser = safeMessage.sender.id === currentUser.id
                const showAvatar =
                  !isCurrentUser && (index === 0 || messages[index - 1]?.sender?.id !== safeMessage.sender.id)
                const showName =
                  !isCurrentUser && (index === 0 || messages[index - 1]?.sender?.id !== safeMessage.sender.id)
                const isConsecutive = index > 0 && messages[index - 1]?.sender?.id === safeMessage.sender.id
                const isSearchResult = searchResults.includes(safeMessage.id)
                const isCurrentSearchResult = searchResults[currentSearchIndex] === safeMessage.id

                return (
                  <div
                    id={`message-${safeMessage.id}`}
                    key={safeMessage.id}
                    className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
                  >
                    <div className={`flex ${isCurrentUser ? "justify-end" : "items-end"} w-full max-w-[85%]`}>
                      {!isCurrentUser && (
                        <div className="flex-shrink-0 mr-2">
                          {showAvatar ? (
                            <ProfileImage
                              userId={safeMessage.sender.id}
                              name={safeMessage.sender.name}
                              size="sm"
                            />
                          ) : (
                            <div className="w-8" />
                          )}
                        </div>
                      )}

                      <div className={`flex flex-col ${isCurrentUser ? "items-end" : "items-start"} group`}>
                        {showName && !isCurrentUser && (
                          <p className="text-xs font-medium text-gray-600 mb-1 ml-1">{safeMessage.sender.name}</p>
                        )}

                        <div className="relative">
                          <div
                            className={`px-4 py-2 max-w-full ${
                              isCurrentUser
                                ? "bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-2xl rounded-tr-sm"
                                : "bg-gray-100 text-gray-800 rounded-2xl rounded-tl-sm"
                            } ${isConsecutive ? (isCurrentUser ? "mr-0" : "ml-0") : ""} shadow-sm ${
                              isCurrentSearchResult ? "ring-2 ring-yellow-400 ring-offset-2" : ""
                            }`}
                          >
                            <p className="text-sm whitespace-pre-wrap break-words">
                              {isSearchResult ? highlightSearchMatches(safeMessage.content) : safeMessage.content}
                            </p>
                          </div>

                          {/* Reaction button */}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white shadow-sm border border-gray-200 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                            style={{
                              [isCurrentUser ? "left" : "right"]: "-8px",
                            }}
                            onClick={() => openReactionPicker(safeMessage.id)}
                          >
                            <Plus className="h-3 w-3 text-gray-500" />
                          </Button>

                          {/* Reaction picker */}
                          {reactionPickerState.open && reactionPickerState.messageId === safeMessage.id && (
                            <div className={`absolute ${isCurrentUser ? "right-0" : "left-0"}`}>
                              <ReactionPicker
                                onEmojiSelect={(emoji) => handleAddReaction(safeMessage.id, emoji)}
                                onClose={closeReactionPicker}
                              />
                            </div>
                          )}
                        </div>

                        {/* Display reactions */}
                        {safeMessage.reactions.length > 0 && (
                          <div
                            className={`flex flex-wrap gap-1 mt-1 ${isCurrentUser ? "justify-end" : "justify-start"}`}
                          >
                            <TooltipProvider>
                              {safeMessage.reactions.map((reaction) => {
                                // Ensure reaction has users array
                                const safeReaction = {
                                  ...reaction,
                                  users: reaction.users || [],
                                }

                                const userHasReacted = safeReaction.users.some((u) => u?.id === currentUser.id)
                                const userNames = safeReaction.users.map((u) => u?.name || "Unknown").join(", ")

                                return (
                                  <Tooltip key={safeReaction.emoji}>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className={`h-6 px-1.5 py-0 text-xs rounded-full border ${
                                          userHasReacted
                                            ? "bg-purple-50 border-purple-200 hover:bg-purple-100"
                                            : "bg-gray-50 hover:bg-gray-100"
                                        }`}
                                        onClick={() => toggleReaction(safeMessage.id, safeReaction.emoji)}
                                      >
                                        <span className="mr-1">{safeReaction.emoji}</span>
                                        <span>{safeReaction.users.length}</span>
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent side="top">
                                      <p>{userNames}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                )
                              })}
                            </TooltipProvider>
                          </div>
                        )}

                        <p className="text-xs text-gray-400 mt-1 mx-1">{formatMessageDate(safeMessage.sentDate)}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Chat footer */}
        <div className="p-3 border-t bg-white">
          <div className="flex items-center">
            <div className="flex space-x-1 mr-2">
              <Popover open={emojiPickerOpen} onOpenChange={setEmojiPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full text-gray-500 hover:text-purple-600 hover:bg-purple-100"
                  >
                    <Smile className="h-5 w-5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0" align="start">
                  {renderEmojiPicker()}
                </PopoverContent>
              </Popover>

              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full text-gray-500 hover:text-purple-600 hover:bg-purple-100"
              >
                <Paperclip className="h-5 w-5" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full text-gray-500 hover:text-purple-600 hover:bg-purple-100"
              >
                <ImageIcon className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex-1 relative">
              <Input
                type="text"
                placeholder="Type a message..."
                className="pr-10 py-2 w-full rounded-full border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </div>

            {newMessage.trim() ? (
              <Button
                variant="default"
                size="icon"
                className="h-9 w-9 rounded-full ml-2 bg-purple-600 hover:bg-purple-700 text-white"
                onClick={handleSendMessage}
              >
                <Send className="h-5 w-5" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full ml-2 text-purple-600 hover:bg-purple-100"
              >
                <ThumbsUp className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // For popup chat window
  return (
    <div
      className={`flex flex-col bg-white rounded-t-lg shadow-xl overflow-hidden ${isMinimized ? "h-12" : "h-[450px]"}`}
      style={{ width: "330px", transition: "height 0.2s ease-in-out" }}
    >
      {/* Chat header */}
      <div className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white">
        <div className="flex items-center cursor-pointer" onClick={toggleMinimize}>
          <Avatar className="h-8 w-8 mr-2 border-2 border-white">
            <AvatarFallback className="bg-purple-300 text-purple-800">
              {safeGroup.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-medium text-sm">{safeGroup.name}</h3>
            <p className="text-xs text-purple-200">
              {safeMembers.some((m) => m?.id !== currentUser.id) ? `${safeMembers.length} members` : "Online"}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-white hover:bg-purple-500 rounded-full"
            onClick={toggleSearch}
          >
            <Search className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-white hover:bg-purple-500 rounded-full"
            onClick={() => setIsInfoOpen(!isInfoOpen)}
          >
            <Info className="h-4 w-4" />
          </Button>
          {onMinimize && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-white hover:bg-purple-500 rounded-full"
              onClick={toggleMinimize}
            >
              {isMinimized ? <Maximize className="h-4 w-4" /> : <Minimize className="h-4 w-4" />}
            </Button>
          )}
          {onClose && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-white hover:bg-purple-500 rounded-full"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Search bar */}
          {isSearchOpen && <SearchBar />}

          {/* Group info panel (if open) */}
          {isInfoOpen && (
            <div className="p-3 border-b bg-white">
              <h4 className="font-medium text-sm text-purple-700 mb-2">Members ({safeMembers.length})</h4>
              <div className="flex flex-wrap gap-2">
                {safeMembers.map((member) => (
                  <div key={member?.id || "unknown"} className="flex flex-col items-center">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="text-xs bg-purple-100 text-purple-800">
                        {(member?.name || "U").charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs mt-1 max-w-[60px] truncate">
                      {member?.name || "Unknown"}
                      {member?.id === currentUser.id && " (You)"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Chat body */}
          <div
            ref={messagesContainerRef}
            className="flex-1 overflow-y-auto p-3"
            style={{
              maxHeight: isInfoOpen
                ? isSearchOpen
                  ? "calc(450px - 200px)"
                  : "calc(450px - 160px)"
                : isSearchOpen
                  ? "calc(450px - 136px)"
                  : "calc(450px - 96px)",
            }}
          >
            {isLoading ? (
              <div className="flex justify-center items-center h-full">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <p>No messages yet</p>
                <p className="text-sm">Be the first to send a message!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message, index) => {
                  // Ensure message has all required properties
                  const safeMessage = {
                    ...message,
                    sender: message.sender || { id: 0, name: "Unknown", email: "" },
                    reactions: message.reactions || [],
                  }

                  const isCurrentUser = safeMessage.sender.id === currentUser.id
                  const showAvatar =
                    !isCurrentUser && (index === 0 || messages[index - 1]?.sender?.id !== safeMessage.sender.id)
                  const showName =
                    !isCurrentUser && (index === 0 || messages[index - 1]?.sender?.id !== safeMessage.sender.id)
                  const isConsecutive = index > 0 && messages[index - 1]?.sender?.id === safeMessage.sender.id
                  const isSearchResult = searchResults.includes(safeMessage.id)
                  const isCurrentSearchResult = searchResults[currentSearchIndex] === safeMessage.id

                  return (
                    <div
                      id={`message-${safeMessage.id}`}
                      key={safeMessage.id}
                      className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`flex ${isCurrentUser ? "justify-end" : "items-end"} w-full max-w-[85%]`}>
                        {!isCurrentUser && (
                          <div className="flex-shrink-0 mr-2">
                            {showAvatar ? (
                              <ProfileImage
                                userId={safeMessage.sender.id}
                                name={safeMessage.sender.name}
                                size="sm"
                              />
                            ) : (
                              <div className="w-8" />
                            )}
                          </div>
                        )}

                        <div className={`flex flex-col ${isCurrentUser ? "items-end" : "items-start"} group`}>
                          {showName && !isCurrentUser && (
                            <p className="text-xs font-medium text-gray-600 mb-1 ml-1">{safeMessage.sender.name}</p>
                          )}

                          <div className="relative">
                            <div
                              className={`px-4 py-2 max-w-full ${
                                isCurrentUser
                                  ? "bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-2xl rounded-tr-sm"
                                  : "bg-gray-100 text-gray-800 rounded-2xl rounded-tl-sm"
                              } ${isConsecutive ? (isCurrentUser ? "mr-0" : "ml-0") : ""} shadow-sm ${
                                isCurrentSearchResult ? "ring-2 ring-yellow-400 ring-offset-2" : ""
                              }`}
                            >
                              <p className="text-sm whitespace-pre-wrap break-words">
                                {isSearchResult ? highlightSearchMatches(safeMessage.content) : safeMessage.content}
                              </p>
                            </div>

                            {/* Reaction button */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white shadow-sm border border-gray-200 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                              style={{
                                [isCurrentUser ? "left" : "right"]: "-8px",
                              }}
                              onClick={() => openReactionPicker(safeMessage.id)}
                            >
                              <Plus className="h-3 w-3 text-gray-500" />
                            </Button>

                            {/* Reaction picker */}
                            {reactionPickerState.open && reactionPickerState.messageId === safeMessage.id && (
                              <div className={`absolute ${isCurrentUser ? "right-0" : "left-0"}`}>
                                <ReactionPicker
                                  onEmojiSelect={(emoji) => handleAddReaction(safeMessage.id, emoji)}
                                  onClose={closeReactionPicker}
                                />
                              </div>
                            )}
                          </div>

                          {/* Display reactions */}
                          {safeMessage.reactions.length > 0 && (
                            <div
                              className={`flex flex-wrap gap-1 mt-1 ${isCurrentUser ? "justify-end" : "justify-start"}`}
                            >
                              <TooltipProvider>
                                {safeMessage.reactions.map((reaction) => {
                                  // Ensure reaction has users array
                                  const safeReaction = {
                                    ...reaction,
                                    users: reaction.users || [],
                                  }

                                  const userHasReacted = safeReaction.users.some((u) => u?.id === currentUser.id)
                                  const userNames = safeReaction.users.map((u) => u?.name || "Unknown").join(", ")

                                  return (
                                    <Tooltip key={safeReaction.emoji}>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className={`h-6 px-1.5 py-0 text-xs rounded-full border ${
                                            userHasReacted
                                              ? "bg-purple-50 border-purple-200 hover:bg-purple-100"
                                              : "bg-gray-50 hover:bg-gray-100"
                                          }`}
                                          onClick={() => toggleReaction(safeMessage.id, safeReaction.emoji)}
                                        >
                                          <span className="mr-1">{safeReaction.emoji}</span>
                                          <span>{safeReaction.users.length}</span>
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent side="top">
                                        <p>{userNames}</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  )
                                })}
                              </TooltipProvider>
                            </div>
                          )}

                          <p className="text-xs text-gray-400 mt-1 mx-1">{formatMessageDate(safeMessage.sentDate)}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Chat footer */}
          <div className="p-3 border-t bg-gray-50">
            <div className="flex items-center">
              <Popover open={emojiPickerOpen} onOpenChange={setEmojiPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full text-gray-500 hover:text-purple-600 hover:bg-purple-100 mr-1"
                  >
                    <Smile className="h-5 w-5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0" align="start">
                  {renderEmojiPicker()}
                </PopoverContent>
              </Popover>

              <div className="flex-1 relative">
                <Input
                  type="text"
                  placeholder="Type a message..."
                  className="pr-10 py-2 w-full rounded-full border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                />
              </div>

              <Button
                variant={newMessage.trim() ? "default" : "ghost"}
                size="icon"
                className={`h-9 w-9 rounded-full ml-1 ${
                  newMessage.trim() ? "bg-purple-600 hover:bg-purple-700 text-white" : "text-gray-400"
                }`}
                onClick={handleSendMessage}
                disabled={!newMessage.trim()}
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
