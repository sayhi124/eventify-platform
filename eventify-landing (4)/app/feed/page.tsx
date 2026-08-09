"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Heart, MessageCircle, Share2, Send } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import AuthService, { type UserInfo } from "@/services/auth-service"
import apiClient from "@/services/api-client"
import DashboardNavbar from "@/components/dashboard-navbar"
import CommentService from "@/services/comment-service"

// Types for post data
interface PostUser {
  id: number
  name: string
  email: string
}

interface PostEvent {
  id: number
  titre: string
  date: string
  lieu: string
  description: string
  statut: string
  images: string[]
  Organizer?: {
    id: number
    organizationName: string
  }
}

interface PostComment {
  id: number
  content: string
  created: string
  user: PostUser
}

interface Post {
  id: number
  title: string
  body: string
  created: string
  user: PostUser
  evenement: PostEvent
  likedByUsers: PostUser[]
  images: any[]
  commensts: PostComment[] // maintaining the backend typo
  likesCount?: number
  isLiked?: boolean
}

export default function EventsFeed() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null)
  const [newComment, setNewComment] = useState<{ [key: string]: string }>({})
  const [showCommentInput, setShowCommentInput] = useState<{ [key: string]: boolean }>({})

  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    // Check authentication and get user info
    const checkAuth = async () => {
      if (!AuthService.isAuthenticated()) {
        router.push("/")
        return
      }

      try {
        // Get user information
        const user = await AuthService.getCurrentUser()
        if (user) {
          setCurrentUser(user)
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
  }, [router])

  useEffect(() => {
    // Fetch posts
    const fetchPosts = async () => {
      if (!currentUser) return

      setLoading(true)
      try {
        // In a real implementation, this would fetch from your API
        // For now, we'll use mock data similar to your existing structure
        const response = await apiClient.get("/posts")
        let fetchedPosts = response.data

        // Process posts data
        if (fetchedPosts && Array.isArray(fetchedPosts)) {
          // Add placeholder counts and format data
          fetchedPosts = fetchedPosts.map((post: Post) => {
            return {
              ...post,
              likesCount: post.likedByUsers?.length || 0,
              isLiked: currentUser ? post.likedByUsers?.some((user) => user.id === currentUser.id) : false,
            }
          })
        }

        setPosts(fetchedPosts)
      } catch (error) {
        console.error("Error fetching posts:", error)

        // If API fails, use mock data for development
        if (process.env.NODE_ENV !== "production") {
          console.log("Using mock post data for development")
          setPosts([
            {
              id: 1,
              title: "Tech Conference 2025 Announcement",
              body: "We're excited to announce our upcoming tech conference! Join us for three days of inspiring talks, workshops, and networking opportunities.",
              created: new Date().toISOString(),
              user: {
                id: 1,
                name: "Tech Events Organizer",
                email: "organizer@example.com",
              },
              evenement: {
                id: 1,
                titre: "Tech Conference 2025",
                date: "2025-09-15",
                lieu: "San Francisco Convention Center",
                description: "The biggest tech event of the year with industry leaders and innovators.",
                statut: "upcoming",
                images: ["/event-1.jpg"],
              },
              likedByUsers: [],
              images: [],
              commensts: [],
              likesCount: 0,
              isLiked: false,
            },
            {
              id: 2,
              title: "Music Festival Lineup Revealed",
              body: "We're thrilled to reveal the lineup for this year's music festival! Check out the amazing artists who will be performing.",
              created: new Date(Date.now() - 86400000).toISOString(),
              user: {
                id: 2,
                name: "Music Festival Team",
                email: "music@example.com",
              },
              evenement: {
                id: 2,
                titre: "Summer Music Festival",
                date: "2025-07-20",
                lieu: "Central Park",
                description: "A three-day music festival featuring top artists from around the world.",
                statut: "upcoming",
                images: ["/event-2.jpg"],
              },
              likedByUsers: [
                {
                  id: currentUser.id || 0,
                  name: "Current User",
                  email: "user@example.com",
                },
              ],
              images: [],
              commensts: [
                {
                  id: 1,
                  content: "Can't wait for this! The lineup looks amazing!",
                  created: new Date(Date.now() - 43200000).toISOString(),
                  user: {
                    id: 3,
                    name: "Music Fan",
                    email: "fan@example.com",
                  },
                },
              ],
              likesCount: 1,
              isLiked: true,
            },
          ])
        }
      } finally {
        setLoading(false)
      }
    }

    if (currentUser) {
      fetchPosts()
    }
  }, [currentUser])

  const handleLike = async (postId: number) => {
    if (!currentUser) return

    try {
      const post = posts.find((p) => p.id === postId)

      if (post?.isLiked) {
        // Unlike post
        await apiClient.delete(`/posts/${postId}/unlike/${currentUser.id}`)
        toast({
          title: "Unliked",
          description: "You've removed your like from this post",
        })
      } else {
        // Like post
        await apiClient.post(`/posts/${postId}/like/${currentUser.id}`)
        toast({
          title: "Liked",
          description: "You've liked this post",
        })
      }

      // Update post in state
      setPosts(
        posts.map((post) => {
          if (post.id === postId) {
            const newIsLiked = !post.isLiked
            return {
              ...post,
              isLiked: newIsLiked,
              likesCount: newIsLiked ? (post.likesCount || 0) + 1 : Math.max(0, (post.likesCount || 0) - 1),
            }
          }
          return post
        }),
      )
    } catch (error) {
      console.error("Error toggling like:", error)

      // For development, just update the UI without API
      if (process.env.NODE_ENV !== "production") {
        setPosts(
          posts.map((post) => {
            if (post.id === postId) {
              const newIsLiked = !post.isLiked
              return {
                ...post,
                isLiked: newIsLiked,
                likesCount: newIsLiked ? (post.likesCount || 0) + 1 : Math.max(0, (post.likesCount || 0) - 1),
              }
            }
            return post
          }),
        )
      } else {
        toast({
          title: "Error",
          description: "Could not process your like. Please try again.",
          variant: "destructive",
        })
      }
    }
  }

  const handleCommentClick = (postId: number) => {
    setShowCommentInput({
      ...showCommentInput,
      [postId]: !showCommentInput[postId],
    })
  }

  const handleShare = (postId: number) => {
    // In a real app, this would open a share dialog or API call
    toast({
      title: "Share",
      description: "Sharing functionality would be implemented here!",
    })
  }

  const handleSubmitComment = async (postId: number) => {
    if (!newComment[postId]?.trim() || !currentUser) return

    try {
      // Add comment using the service
      await CommentService.addComment(currentUser.id, postId, newComment[postId])

      // Fetch updated comments
      const updatedComments = await CommentService.getCommentsByPost(postId)

      // Update post in state with new comments
      setPosts(
        posts.map((post) => {
          if (post.id === postId) {
            return {
              ...post,
              commensts: updatedComments,
            }
          }
          return post
        }),
      )

      // Clear input
      setNewComment({
        ...newComment,
        [postId]: "",
      })

      toast({
        title: "Comment added",
        description: "Your comment has been posted successfully!",
      })
    } catch (error) {
      console.error("Error adding comment:", error)
      toast({
        title: "Error",
        description: "Could not post your comment. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return "Date unavailable"

    try {
      const date = new Date(dateString)
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch (error) {
      return "Invalid date"
    }
  }

  // Get image URL from event
  const getEventImage = (event: PostEvent) => {
    if (event.images && event.images.length > 0 && event.images[0]) {
      return event.images[0]
    }
    return `/event-${(event.id % 5) + 1}.jpg`
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Use the DashboardNavbar component */}
      <DashboardNavbar />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold mb-6 text-[#8a2be2]">Event Updates</h2>

          {loading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((_, index) => (
                <div key={index} className="bg-white rounded-lg shadow-md p-6 animate-pulse">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-300 rounded w-1/3 mb-2"></div>
                      <div className="h-3 bg-gray-300 rounded w-1/4"></div>
                    </div>
                  </div>
                  <div className="h-4 bg-gray-300 rounded w-full mb-2"></div>
                  <div className="h-4 bg-gray-300 rounded w-full mb-2"></div>
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-4"></div>
                  <div className="h-48 bg-gray-300 rounded w-full mb-4"></div>
                  <div className="flex justify-between">
                    <div className="h-8 bg-gray-300 rounded w-1/4"></div>
                    <div className="h-8 bg-gray-300 rounded w-1/4"></div>
                    <div className="h-8 bg-gray-300 rounded w-1/4"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-6 text-center">
              <p className="text-gray-500">No posts available. Follow events to see posts here!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {posts.map((post) => (
                <div key={post.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                  {/* Post header */}
                  <div className="p-4 flex items-start space-x-4">
                    <div className="relative w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-purple-100">
                      {post.user && (
                        <div className="w-full h-full flex items-center justify-center text-purple-600 font-bold text-lg">
                          {post.user.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{post.user?.name || "Event Organizer"}</h3>
                      <p className="text-gray-500 text-sm">{formatDate(post.created)}</p>
                    </div>
                  </div>

                  {/* Post content */}
                  <div className="px-4 pb-3">
                    <h2 className="text-xl font-bold mb-2">{post.title}</h2>
                    <p className="text-gray-700 mb-3">{post.body}</p>

                    {/* Event details */}
                    {post.evenement && (
                      <div className="bg-purple-50 p-3 rounded-md mb-4">
                        <h4 className="font-semibold text-purple-700 mb-2">{post.evenement.titre}</h4>
                        <div className="flex items-center text-purple-700 mb-1">
                          <span className="text-sm font-medium">{formatDate(post.evenement.date)}</span>
                        </div>
                        <div className="flex items-center text-purple-700">
                          <span className="text-sm font-medium">{post.evenement.lieu}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Post image */}
                  {post.evenement && (
                    <div className="relative w-full h-64">
                      <Image
                        src={getEventImage(post.evenement) || "/placeholder.svg"}
                        alt={post.evenement.titre || "Event"}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}

                  {/* Post stats */}
                  <div className="px-4 py-2 border-t border-b border-gray-100 flex justify-between text-gray-500 text-sm">
                    <div>
                      {post.likesCount > 0 && (
                        <span>
                          {post.likesCount} {post.likesCount === 1 ? "like" : "likes"}
                        </span>
                      )}
                    </div>
                    <div className="flex space-x-4">
                      {post.commensts && post.commensts.length > 0 && (
                        <span>
                          {post.commensts.length} {post.commensts.length === 1 ? "comment" : "comments"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Post actions */}
                  <div className="px-4 py-2 flex justify-between border-b border-gray-100">
                    <button
                      onClick={() => handleLike(post.id)}
                      className={`flex items-center space-x-1 px-4 py-2 rounded-md transition-colors ${
                        post.isLiked ? "text-purple-600 bg-purple-50" : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${post.isLiked ? "fill-purple-600 text-purple-600" : ""}`} />
                      <span>Like</span>
                    </button>

                    <button
                      onClick={() => handleCommentClick(post.id)}
                      className="flex items-center space-x-1 px-4 py-2 rounded-md text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                      <MessageCircle className="w-5 h-5" />
                      <span>Comment</span>
                    </button>

                    <button
                      onClick={() => handleShare(post.id)}
                      className="flex items-center space-x-1 px-4 py-2 rounded-md text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                      <Share2 className="w-5 h-5" />
                      <span>Share</span>
                    </button>
                  </div>

                  {/* Comments section */}
                  <div className="px-4 py-2">
                    {/* Comment input */}
                    {(showCommentInput[post.id] || (post.commensts && post.commensts.length > 0)) && (
                      <div className="mb-4">
                        <div className="flex items-start space-x-2 mb-4">
                          <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0 bg-purple-100 flex items-center justify-center">
                            <span className="text-purple-600 font-bold">
                              {currentUser?.name?.charAt(0).toUpperCase() || "U"}
                            </span>
                          </div>
                          <div className="flex-1 flex">
                            <input
                              type="text"
                              value={newComment[post.id] || ""}
                              onChange={(e) =>
                                setNewComment({
                                  ...newComment,
                                  [post.id]: e.target.value,
                                })
                              }
                              placeholder="Write a comment..."
                              className="flex-1 border border-gray-300 rounded-l-full py-2 px-4 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                              onKeyPress={(e) => {
                                if (e.key === "Enter") {
                                  handleSubmitComment(post.id)
                                }
                              }}
                            />
                            <button
                              onClick={() => handleSubmitComment(post.id)}
                              className="bg-purple-600 text-white rounded-r-full px-4 hover:bg-purple-700 transition-colors"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Existing comments */}
                        {post.commensts && post.commensts.length > 0 && (
                          <div className="space-y-3">
                            {post.commensts.map((comment) => (
                              <div key={comment.id} className="flex space-x-2">
                                <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0 bg-purple-100 flex items-center justify-center">
                                  <span className="text-purple-600 font-bold">
                                    {comment.user?.name.charAt(0).toUpperCase() || "U"}
                                  </span>
                                </div>
                                <div className="flex-1">
                                  <div className="bg-gray-100 rounded-lg p-3">
                                    <p className="font-medium text-sm">{comment.user?.name || "User"}</p>
                                    <p className="text-gray-700">{comment.content}</p>
                                  </div>
                                  <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500">
                                    <span>{formatDate(comment.created)}</span>
                                    <button className="hover:text-gray-700">Like</button>
                                    <button className="hover:text-gray-700">Reply</button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
