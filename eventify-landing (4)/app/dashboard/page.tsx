"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { PostCard } from "@/components/post-card"
import { EventCard } from "@/components/event-card"
import DashboardNavbar from "@/components/dashboard-navbar"
import AuthService from "@/services/auth-service"
import apiClient from "@/services/api-client"
import CommentService from "@/services/comment-service"
import { FeedbackForm } from "@/components/feedback-form"
import { Calendar, Mail, MapPin, User } from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"
import Image from "next/image"
import { ProfileImage } from "@/components/profile-image"

// Types
interface User {
  id: number
  name: string
  email: string
  profileImage?: {
    type: string
    data: string
  }
  role: string
}

interface Event {
  id: number
  titre: string
  date: string
  lieu: string
  description: string
  statut: string
  eventImages?: Image[]
  Organizer?: {
    id: number
    organizationName: string
    phoneNumber: string
    isPrimary: boolean
    user_name: string
    user_email: string
  }
}

interface Image {
  id: number
  name: string
  type: string
  data: string
}

interface Comment {
  id: number
  body: string
  created: string
  user: User
}

interface Post {
  id: number
  title: string
  body: string
  created: string
  user: User
  evenement: Event
  likedByUsers: User[]
  images: Image[]
  commensts: Comment[]
  isLiked?: boolean
}

export default function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [activeTab, setActiveTab] = useState("feed")

  // Use a ref to track if data has been fetched
  const dataFetchedRef = useRef(false)

  const router = useRouter()
  const { toast } = useToast()

  // Check authentication and get user info - only run once
  useEffect(() => {
    const checkAuth = async () => {
      if (!AuthService.isAuthenticated()) {
        router.push("/")
        return
      }

      try {
        const user = await AuthService.getCurrentUser()
        if (user) {
          setCurrentUser({
            id: user.id,
            name: user.name,
            email: user.email,
            profileImage: user.profileImage,
            role: user.role,
          })
        } else {
          // If we couldn't get the user data, redirect to login
          AuthService.logout()
          router.push("/")
        }
      } catch (error) {
        console.error("Error getting user data:", error)
        AuthService.logout()
        router.push("/")
      }
    }

    checkAuth()
  }, [router]) // Only depend on router

  // Fetch posts and events - separate from the auth check
  useEffect(() => {
    // Only fetch data if we have a user and haven't fetched data yet
    if (currentUser && !dataFetchedRef.current) {
      const fetchData = async () => {
        setLoading(true)
        try {
          // Fetch posts
          const postsResponse = await apiClient.get("/posts")
          const fetchedPosts = postsResponse.data

          // Process posts to add UI state
          const processedPosts = fetchedPosts.map((post: Post) => ({
            ...post,
            isLiked: post.likedByUsers?.some((user) => user.id === currentUser.id) || false,
          }))

          setPosts(processedPosts)

          // Fetch events
          const eventsResponse = await apiClient.get("/events/all")
          const fetchedEvents = eventsResponse.data

          // Fetch images for each event
          for (const event of fetchedEvents) {
            try {
              const imagesResponse = await apiClient.get(`/images/by-event/${event.id}`)
              if (imagesResponse.data && imagesResponse.data.length > 0) {
                event.eventImages = imagesResponse.data
              }
            } catch (error) {
              console.error(`Error fetching images for event ${event.id}:`, error)
            }
          }

          setEvents(fetchedEvents)

          // Mark data as fetched
          dataFetchedRef.current = true
        } catch (error) {
          console.error("Error fetching data:", error)
          toast({
            title: "Error",
            description: "Failed to load content. Please try again later.",
            variant: "destructive",
          })

          // Set empty arrays to avoid undefined errors
          setPosts([])
          setEvents([])
        } finally {
          setLoading(false)
        }
      }

      fetchData()
    }
  }, [currentUser]) // Only depend on currentUser, not toast

  // Handle like/unlike
  const handleLike = async (postId: number) => {
    if (!currentUser) return

    try {
      const post = posts.find((p) => p.id === postId)
      if (!post) return

      if (post.isLiked) {
        // Unlike post
        await apiClient.delete(`/posts/${postId}/unlike/${currentUser.id}`)

        // Update state
        setPosts(
          posts.map((p) => {
            if (p.id === postId) {
              return {
                ...p,
                likedByUsers: p.likedByUsers.filter((user) => user.id !== currentUser.id),
                isLiked: false,
              }
            }
            return p
          }),
        )

        toast({
          title: "Unliked",
          description: "You've removed your like from this post",
        })
      } else {
        // Like post
        await apiClient.post(`/posts/${postId}/like/${currentUser.id}`)

        // Update state
        setPosts(
          posts.map((p) => {
            if (p.id === postId) {
              return {
                ...p,
                likedByUsers: [
                  ...p.likedByUsers,
                  {
                    id: currentUser.id,
                    name: currentUser.name,
                    email: currentUser.email,
                  },
                ],
                isLiked: true,
              }
            }
            return p
          }),
        )

        toast({
          title: "Liked",
          description: "You've liked this post",
        })
      }
    } catch (error) {
      console.error("Error toggling like:", error)
      toast({
        title: "Error",
        description: "Could not process your like. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Handle comment submission
  const handleComment = async (postId: number, commentText: string) => {
    if (!currentUser || !commentText.trim()) return

    try {
      // Try both methods to add a comment
      try {
        // First try with form data approach
        await CommentService.addComment(currentUser.id, postId, commentText)
      } catch (error) {
        // If that fails, try with JSON format
        await CommentService.addCommentJson(currentUser.id, postId, commentText)
      }

      // Refresh the posts to get updated comments
      const postsResponse = await apiClient.get("/posts")
      const fetchedPosts = postsResponse.data

      // Process posts to add UI state
      const processedPosts = fetchedPosts.map((post: Post) => ({
        ...post,
        isLiked: post.likedByUsers?.some((user) => user.id === currentUser.id) || false,
      }))

      setPosts(processedPosts)

      toast({
        title: "Comment added",
        description: "Your comment has been posted successfully!",
      })
    } catch (error: any) {
      console.error("Error adding comment:", error)

      // Provide more specific error message based on status code
      let errorMessage = "Could not post your comment. Please try again."

      if (error.response) {
        if (error.response.status === 403) {
          errorMessage = "You don't have permission to comment on this post. Please log in again."
        } else if (error.response.status === 401) {
          errorMessage = "Your session has expired. Please log in again."
        }
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

    // Format date for display
  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A"
    try {
      return format(new Date(dateString), "MMMM d, yyyy")
    } catch (error) {
      return "N/A"
    }
  }
  // Render loading skeletons
  const renderSkeletons = (count: number, type: "post" | "event") => {
    return Array(count)
      .fill(0)
      .map((_, index) => (
        <div
          key={index}
          className={`bg-white rounded-lg shadow-md animate-pulse ${type === "post" ? "p-4 space-y-4" : "h-48"}`}
        >
          {type === "post" ? (
            <>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                <div className="space-y-1 flex-1">
                  <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/6"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
              </div>
              <div className="h-48 bg-gray-200 rounded"></div>
              <div className="flex justify-between">
                <div className="h-8 bg-gray-200 rounded w-1/4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/4"></div>
              </div>
            </>
          ) : (
            <>
              <div className="h-24 bg-gray-200 rounded-t"></div>
              <div className="p-3 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </div>
            </>
          )}
        </div>
      ))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Dashboard Navbar */}
      <DashboardNavbar />

      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Main content area */}
          <div className="md:w-2/3">
            <Tabs defaultValue="feed" value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="feed">Feed</TabsTrigger>
                <TabsTrigger value="events">Events</TabsTrigger>
              </TabsList>

              <TabsContent value="feed" className="space-y-6">
                <h2 className="text-2xl font-bold text-purple-800">Your Feed</h2>

                {loading ? (
                  <div className="space-y-6">{renderSkeletons(3, "post")}</div>
                ) : posts.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-md p-8 text-center">
                    <h3 className="text-xl font-semibold mb-2">No posts yet</h3>
                    <p className="text-gray-600 mb-4">Follow events and users to see posts in your feed</p>
                    <Button onClick={() => setActiveTab("events")} className="bg-purple-600 hover:bg-purple-700">
                      Explore Events
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {posts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        currentUserId={currentUser?.id || 0}
                        onLike={handleLike}
                        onComment={handleComment}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="events">
                <h2 className="text-2xl font-bold text-purple-800 mb-6">All Events</h2>

                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {renderSkeletons(6, "event")}
                  </div>
                ) : events.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-md p-8 text-center">
                    <h3 className="text-xl font-semibold mb-2">No events found</h3>
                    <p className="text-gray-600">Check back later for upcoming events</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {events.map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="md:w-1/3">
            <div className="sticky top-4 space-y-6 hover:overflow-y-auto hover:max-h-[calc(100vh-2rem)] transition-all duration-300 scrollbar-hide">
            {/* User profile card */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-purple-800 p-4 text-white">
                <div className="flex items-center space-x-4">
                    <ProfileImage
                      userId={currentUser?.id || 0}
                      name={currentUser?.name || "User"}
                      size="lg"
                    />
                  <div>
                    <h3 className="text-xl font-bold">{currentUser?.name || "User"}</h3>
                    <p className="text-white/80">{currentUser?.role || "Member"}</p>
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center text-gray-600">
                  <Mail className="w-4 h-4 mr-2" />
                  <span>{currentUser?.email || "No email available"}</span>
                </div>

                <div className="flex items-center text-gray-600">
                  <User className="w-4 h-4 mr-2" />
                  <span>Role: {currentUser?.role || "Member"}</span>
                </div>
                </div>

              <div className="p-4">
                <Link href="/profile">
                  <Button className="w-full bg-purple-600 hover:bg-purple-700">View Profile</Button>
                </Link>
              </div>
            </div>

            {/* Trending events */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-lg font-bold mb-4">Trending Events</h3>
              <div className="space-y-4">
                {loading ? (
                  Array(3)
                    .fill(0)
                    .map((_, index) => (
                      <div key={index} className="flex items-center gap-3 animate-pulse">
                        <div className="w-12 h-12 bg-gray-200 rounded"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                        </div>
                      </div>
                    ))
                ) : events.length > 0 ? (
                  events.slice(0, 3).map((event) => (
                    <div key={event.id} className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded overflow-hidden">
                        {event.eventImages && event.eventImages[0] ? (
                          <img
                            src={`data:${event.eventImages[0].type};base64,${event.eventImages[0].data}`}
                            alt={event.titre}
                            className="object-cover w-full h-full"
                          />
                        ) : (
                          <div className="w-full h-full bg-purple-100 flex items-center justify-center">
                            <span className="text-purple-800 text-xs">Event</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm truncate">{event.titre}</h4>
                        <p className="text-xs text-gray-500 truncate">{event.lieu}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-2">No trending events</p>
                )}
              </div>
              {events.length > 0 && (
                <Button
                  variant="outline"
                  className="w-full mt-4 border-purple-600 text-purple-600 hover:bg-purple-50"
                  onClick={() => setActiveTab("events")}
                >
                  View All Events
                </Button>
              )}
            </div>

            {/* Feedback Form */}
            <FeedbackForm />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
