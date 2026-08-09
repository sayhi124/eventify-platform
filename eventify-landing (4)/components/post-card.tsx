"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { Heart, MessageCircle, Share2, Send, ChevronRight, Edit, Trash2, Smile } from "lucide-react"
import { ImageCarousel } from "./image-carousel"
import { formatDistanceToNow } from "date-fns"
import { useToast } from "@/components/ui/use-toast"
import CommentService from "@/services/comment-service"
import { ProfileImage } from "@/components/profile-image"
import EmojiPicker, { EmojiClickData } from 'emoji-picker-react'
import { createPortal } from "react-dom"

interface User {
  id: number
  name: string
  email: string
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

interface PostCardProps {
  post: Post
  currentUserId: number
  onLike: (postId: number) => void
  onComment: (postId: number, comment: string) => void
  isOrganizer?: boolean
  onDelete?: (postId: number) => void
  onEdit?: (post: Post) => void
}

export function PostCard({
  post,
  currentUserId,
  onLike,
  onComment,
  isOrganizer = false,
  onDelete,
  onEdit,
}: PostCardProps) {
  const [commentText, setCommentText] = useState("")
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState<Comment[]>(post.commensts || [])
  const [isLoadingComments, setIsLoadingComments] = useState(false)
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const emojiButtonRef = useRef<HTMLButtonElement>(null)
  const emojiPickerRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  // Add click outside handler for emoji picker
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        emojiPickerRef.current && 
        !emojiPickerRef.current.contains(event.target as Node) &&
        emojiButtonRef.current &&
        !emojiButtonRef.current.contains(event.target as Node)
      ) {
        setShowEmojiPicker(false)
      }
    }

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showEmojiPicker])

  // Prevent closing on scroll
  useEffect(() => {
    if (showEmojiPicker) {
      const handleScroll = () => {
        // Update position on scroll instead of closing
        if (emojiButtonRef.current) {
          const rect = emojiButtonRef.current.getBoundingClientRect()
          if (emojiPickerRef.current) {
            emojiPickerRef.current.style.top = `${rect.bottom + 8}px`
            emojiPickerRef.current.style.right = `${window.innerWidth - rect.right}px`
          }
        }
      }

      window.addEventListener('scroll', handleScroll)
      return () => window.removeEventListener('scroll', handleScroll)
    }
  }, [showEmojiPicker])

  // Fetch comments when showComments is toggled to true
  useEffect(() => {
    if (showComments && comments.length === 0) {
      fetchComments()
    }
  }, [showComments])

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return formatDistanceToNow(date, { addSuffix: true })
    } catch (error) {
      return "some time ago"
    }
  }

  // Get image URLs from post
  const getImageUrls = () => {
    // If we're in an event context and this is an event post, we might want to skip images
    // to avoid redundancy since we're already showing the event image elsewhere
    const isInEventContext = window.location.pathname.includes("/events/")

    if (!post.images || post.images.length === 0) {
      // Fallback to event images if post has no images
      if (post.evenement?.eventImages && post.evenement.eventImages.length > 0) {
        return post.evenement.eventImages.map((img) => `data:${img.type};base64,${img.data}`)
      }
      // Use a placeholder if no images are available
      return isInEventContext ? [] : [`/placeholder.svg?height=400&width=600&query=event`]
    }

    return post.images.map((img) => `data:${img.type};base64,${img.data}`)
  }

  // Fetch comments for this post
  const fetchComments = async () => {
    setIsLoadingComments(true)
    try {
      const fetchedComments = await CommentService.getCommentsByPost(post.id)
      setComments(fetchedComments)
    } catch (error) {
      console.error("Error fetching comments:", error)
      toast({
        title: "Error",
        description: "Failed to load comments. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingComments(false)
    }
  }

  // Update the handleSubmitComment function to provide better error handling and debugging
  const handleSubmitComment = async () => {
    if (commentText.trim() && !isSubmittingComment) {
      setIsSubmittingComment(true)
      try {
        console.log(`Attempting to add comment to post ${post.id} by user ${currentUserId}`)

        // First try with the form data approach
        try {
          console.log("Trying form data approach...")
          await CommentService.addComment(currentUserId, post.id, commentText)
        } catch (error) {
          console.log("Form data approach failed, trying JSON format...")
          // If that fails, try with JSON format
          await CommentService.addCommentJson(currentUserId, post.id, commentText)
        }

        // Call the parent component's onComment handler
        onComment(post.id, commentText)

        // Refresh comments
        await fetchComments()

        // Clear the input
        setCommentText("")

        // Show success message
        toast({
          title: "Comment added",
          description: "Your comment has been posted successfully!",
        })
      } catch (error: any) {
        console.error("Error adding comment:", error)

        // Provide more specific error message based on status code
        let errorMessage = "Could not post your comment. Please try again."

        if (error.response) {
          console.error("Response status:", error.response.status)
          console.error("Response data:", error.response.data)

          if (error.response.status === 403) {
            errorMessage = "You don't have permission to comment on this post. Please log in again."
          } else if (error.response.status === 401) {
            errorMessage = "Your session has expired. Please log in again."
          } else if (error.response.status === 404) {
            errorMessage = "Comment service not found. Please try again later."
          } else if (error.response.status === 400) {
            errorMessage = "Invalid comment format. Please try again."
          }
        } else if (error.request) {
          // The request was made but no response was received
          console.error("No response received:", error.request)
          errorMessage = "No response from server. Please check your connection."
        } else {
          // Something happened in setting up the request
          console.error("Error message:", error.message)
        }

        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })

        // In development mode, try to use mock data
        if (process.env.NODE_ENV !== "production") {
          console.log("Using mock comment data for development")
          const mockComment = {
            id: Math.floor(Math.random() * 1000),
            body: commentText,
            created: new Date().toISOString(),
            user: {
              id: currentUserId,
              name: "Current User",
              email: "user@example.com",
            },
          }

          // Add the mock comment to the list
          setComments([...comments, mockComment])

          // Clear the input
          setCommentText("")

          toast({
            title: "Comment added (mock)",
            description: "Using mock data since the API request failed",
          })
        }
      } finally {
        setIsSubmittingComment(false)
      }
    }
  }

  const isLiked = post.likedByUsers?.some((user) => user.id === currentUserId) || false
  const likeCount = post.likedByUsers?.length || 0
  const commentCount = comments?.length || post.commensts?.length || 0

  // Check if we're in an event context to apply different styling
  const isInEventContext = typeof window !== "undefined" && window.location.pathname.includes("/events/")

  const onEmojiClick = (emojiData: EmojiClickData) => {
    setCommentText(prev => prev + emojiData.emoji)
  }

  return (
    <div
      className={`bg-white rounded-xl shadow-md overflow-hidden ${isInEventContext ? "border border-purple-100" : ""}`}
    >
      {/* Post header */}
      <div className="p-4 flex items-center space-x-3">
        <ProfileImage userId={post.user?.id} name={post.user?.name || "Unknown"} size="md" />
        <div className="flex-1">
          <h3 className="font-semibold">{post.user?.name || "Unknown User"}</h3>
          <p className="text-xs text-gray-500">{formatDate(post.created)}</p>
        </div>

        {/* Three dots menu - only visible for organizers */}
        {isOrganizer && (
          <div className="relative">
            <button
              className="p-1 rounded-full hover:bg-gray-100 transition-colors"
              onClick={() => {
                if (onEdit) onEdit(post)
              }}
            >
              <Edit className="h-5 w-5 text-gray-500" />
            </button>
            <button
              className="p-1 rounded-full hover:bg-gray-100 transition-colors ml-2"
              onClick={() => {
                if (onDelete) onDelete(post.id)
              }}
            >
              <Trash2 className="h-5 w-5 text-red-500" />
            </button>
          </div>
        )}
      </div>

      {/* Post content */}
      <div className="px-4 pb-3">
        <h2 className="text-xl font-bold mb-2">{post.title}</h2>
        <p className="text-gray-700 mb-4">{post.body}</p>
      </div>

      {/* Post images */}
      <ImageCarousel images={getImageUrls()} alt={post.title} />

      {/* Event info if available and we're not already on the event page */}
      {post.evenement && !window.location.pathname.includes(`/events/${post.evenement.id}`) && (
        <div className="px-4 py-3 bg-purple-50">
          <div className="flex items-center">
            <div className="flex-1">
              <h4 className="font-medium text-purple-900">{post.evenement.titre}</h4>
              <p className="text-sm text-purple-700">
                {new Date(post.evenement.date).toLocaleDateString()} • {post.evenement.lieu}
              </p>
            </div>
            <Link
              href={`/events/${post.evenement.id}`}
              className="text-purple-700 hover:text-purple-900 flex items-center text-sm font-medium"
            >
              View Event <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </div>
        </div>
      )}

      {/* Like and comment counts */}
      <div className="px-4 py-2 border-t border-b border-gray-100 flex justify-between text-sm text-gray-500">
        <div>{likeCount > 0 && `${likeCount} ${likeCount === 1 ? "like" : "likes"}`}</div>
        <div>{commentCount > 0 && `${commentCount} ${commentCount === 1 ? "comment" : "comments"}`}</div>
      </div>

      {/* Action buttons */}
      <div className="px-4 py-2 flex justify-between">
        <button
          onClick={() => onLike(post.id)}
          className={`flex items-center gap-2 px-3 py-1 rounded-md transition-colors ${
            isLiked ? "text-purple-600 bg-purple-50" : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <Heart
            className={`h-5 w-5 ${isLiked ? "fill-purple-600 text-purple-600" : ""}`}
            fill={isLiked ? "currentColor" : "none"}
          />
          <span>{isLiked ? "Liked" : "Like"}</span>
        </button>

        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-2 px-3 py-1 rounded-md text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <MessageCircle className="h-5 w-5" />
          <span>Comment</span>
        </button>

        <button className="flex items-center gap-2 px-3 py-1 rounded-md text-gray-600 hover:bg-gray-100 transition-colors">
          <Share2 className="h-5 w-5" />
          <span>Share</span>
        </button>
      </div>

      {/* Comments section */}
      {showComments && (
        <div className="px-4 py-3 border-t border-gray-100">
          {/* Comment input */}
          <div className="flex items-start gap-2 mb-4">
            <ProfileImage userId={currentUserId} name="You" size="sm" />
            <div className="flex-1 flex flex-col">
              <div className="flex">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 border border-gray-300 rounded-l-full py-2 px-4 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleSubmitComment()
                  }
                }}
                disabled={isSubmittingComment}
              />
                <div className="relative">
                  <button
                    ref={emojiButtonRef}
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="border border-gray-300 border-l-0 px-3 hover:bg-gray-50 transition-colors flex items-center justify-center h-full"
                    type="button"
                  >
                    <Smile className="h-5 w-5 text-gray-500 hover:text-purple-600 transition-colors" />
                  </button>
                  {showEmojiPicker && typeof window !== 'undefined' && emojiButtonRef.current && createPortal(
                    <div 
                      ref={emojiPickerRef}
                      style={{
                        position: 'fixed',
                        top: emojiButtonRef.current.getBoundingClientRect().bottom + 8,
                        right: window.innerWidth - emojiButtonRef.current.getBoundingClientRect().right,
                        zIndex: 9999
                      }}
                    >
                      <EmojiPicker
                        onEmojiClick={onEmojiClick}
                        width={350}
                        height={400}
                        searchDisabled={false}
                        skinTonesDisabled={false}
                      />
                    </div>,
                    document.body
                  )}
                </div>
              <button
                onClick={handleSubmitComment}
                className={`bg-purple-600 text-white rounded-r-full px-4 hover:bg-purple-700 transition-colors ${
                  isSubmittingComment ? "opacity-70 cursor-not-allowed" : ""
                }`}
                disabled={isSubmittingComment}
              >
                {isSubmittingComment ? (
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
              </div>
            </div>
          </div>

          {/* Loading state */}
          {isLoadingComments && (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
            </div>
          )}

          {/* Existing comments */}
          {!isLoadingComments && comments && comments.length > 0 ? (
            <div className="space-y-3">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-2">
                  <ProfileImage userId={comment.user?.id} name={comment.user?.name || "Unknown"} size="sm" />
                  <div className="flex-1">
                    <div className="bg-gray-100 rounded-lg p-3">
                      <p className="font-medium text-sm">{comment.user?.name || "Unknown User"}</p>
                      <p className="text-gray-700">{comment.body}</p>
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
          ) : !isLoadingComments ? (
            <p className="text-center text-gray-500 py-2">No comments yet. Be the first to comment!</p>
          ) : null}
        </div>
      )}
    </div>
  )
}
