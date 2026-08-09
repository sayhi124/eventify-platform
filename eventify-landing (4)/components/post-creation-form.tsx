"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import Image from "next/image"
import {
  X,
  Camera,
  Video,
  Calendar,
  Smile,
  MapPin,
  FileImageIcon as FileGif,
  MoreHorizontal,
  Loader2,
  ImagePlus,
} from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import apiClient from "@/services/api-client"
import { ProfileImage } from "@/components/profile-image"

interface PostCreationFormProps {
  eventId: number
  onPostCreated: () => void
  currentUser: any
}

export default function PostCreationForm({ eventId, onPostCreated, currentUser }: PostCreationFormProps) {
  const [postText, setPostText] = useState("")
  const [showFullForm, setShowFullForm] = useState(false)
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  // Close modal when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        handleCloseModal()
      }
    }

    if (showFullForm) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [showFullForm])

  // Handle escape key to close modal
  useEffect(() => {
    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        handleCloseModal()
      }
    }

    if (showFullForm) {
      document.addEventListener("keydown", handleEscapeKey)
    }

    return () => {
      document.removeEventListener("keydown", handleEscapeKey)
    }
  }, [showFullForm])

  const handleCloseModal = () => {
    // Ask for confirmation if there's content
    if (postText.trim() || selectedImages.length > 0) {
      if (window.confirm("Are you sure you want to discard this post?")) {
        resetForm()
      }
    } else {
      resetForm()
    }
  }

  const resetForm = () => {
    setShowFullForm(false)
    setPostText("")
    // Clean up image previews
    imagePreviewUrls.forEach((url) => URL.revokeObjectURL(url))
    setSelectedImages([])
    setImagePreviewUrls([])
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files)

      // Create preview URLs
      const newImagePreviewUrls = filesArray.map((file) => URL.createObjectURL(file))

      setSelectedImages((prev) => [...prev, ...filesArray])
      setImagePreviewUrls((prev) => [...prev, ...newImagePreviewUrls])
    }
  }

  const removeImage = (index: number) => {
    // Revoke the object URL to avoid memory leaks
    URL.revokeObjectURL(imagePreviewUrls[index])

    setSelectedImages((prev) => prev.filter((_, i) => i !== index))
    setImagePreviewUrls((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (!postText.trim() && selectedImages.length === 0) {
      toast({
        title: "Empty post",
        description: "Please add some text or images to your post",
        variant: "destructive",
      })
      return
    }

    if (!currentUser) {
      toast({
        title: "Authentication required",
        description: "Please log in to create a post",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      // Create form data
      const formData = new FormData()

      // Create post object
      const post = {
        title: postText.substring(0, 50), // Use first 50 chars as title
        body: postText,
      }

      // Add post as JSON string in a part named "post"
      formData.append("post", new Blob([JSON.stringify(post)], { type: "application/json" }))

      // Add images if any
      selectedImages.forEach((image) => {
        formData.append("images", image)
      })

      // Send request
      await apiClient.post(`/posts/createPost/${currentUser.id}/${eventId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      // Reset form
      resetForm()

      // Notify parent component to refresh posts
      onPostCreated()

      toast({
        title: "Post created",
        description: "Your post has been published successfully",
      })
    } catch (error) {
      console.error("Error creating post:", error)
      toast({
        title: "Error",
        description: "Failed to create post. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {/* Compact form (initial state) */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
        <div className="p-4 flex items-center space-x-3" onClick={() => setShowFullForm(true)}>
          <ProfileImage
            userId={currentUser?.id || 0}
            name={currentUser?.name || "User"}
            size="md"
          />
          <div className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-gray-500 cursor-pointer hover:bg-gray-200 transition-colors">
            Que voulez-vous dire ?
          </div>
        </div>

        {/* Quick action buttons */}
        <div className="px-4 pb-3 flex justify-between border-t border-gray-100 pt-2">
          <button
            className="flex items-center space-x-2 text-purple-500 px-3 py-1 rounded-md hover:bg-gray-100 transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              setShowFullForm(true)
              setTimeout(() => {
                if (fileInputRef.current) fileInputRef.current.click()
              }, 100)
            }}
          >
            <Camera size={20} />
            <span className="text-sm font-medium">Add Photos</span>
          </button>

          <button
            className="flex items-center space-x-2 text-purple-500 px-3 py-1 rounded-md hover:bg-gray-100 transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              setShowFullForm(true)
            }}
          >
            <Calendar size={20} />
            <span className="text-sm font-medium">Event Update</span>
          </button>

          <button
            className="flex items-center space-x-2 text-purple-500 px-3 py-1 rounded-md hover:bg-gray-100 transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              setShowFullForm(true)
            }}
          >
            <MapPin size={20} />
            <span className="text-sm font-medium">Location</span>
          </button>
        </div>
      </div>

      {/* Modal for full form */}
      {showFullForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div ref={modalRef} className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal header */}
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="font-bold text-xl text-center flex-1">Créer une publication</h3>
              <button
                onClick={handleCloseModal}
                className="text-gray-500 hover:bg-gray-100 p-1 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* User info */}
            <div className="p-4 border-b">
              <div className="flex items-center space-x-3">
                <ProfileImage
                  userId={currentUser?.id || 0}
                  name={currentUser?.name || "User"}
                  size="md"
                />
                <div>
                  <p className="font-semibold">{currentUser?.name || "User"}</p>
                  <div className="bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded-md flex items-center">
                    <span>Organizer</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Post content */}
            <div className="p-4">
              <textarea
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Que voulez-vous dire ?"
                className="w-full border-none focus:ring-0 resize-none mb-4 min-h-[120px] text-lg"
                autoFocus
              />

              {/* Image previews */}
              {imagePreviewUrls.length > 0 && (
                <div className="mb-4">
                  <div
                    className={`grid ${
                      imagePreviewUrls.length === 1
                        ? "grid-cols-1"
                        : imagePreviewUrls.length === 2
                          ? "grid-cols-2"
                          : "grid-cols-3"
                    } gap-2`}
                  >
                    {imagePreviewUrls.map((url, index) => (
                      <div key={index} className="relative rounded-lg overflow-hidden aspect-square">
                        <Image src={url || "/placeholder.svg"} alt={`Preview ${index}`} fill className="object-cover" />
                        <button
                          onClick={() => removeImage(index)}
                          className="absolute top-2 right-2 bg-black bg-opacity-50 text-white rounded-full p-1 hover:bg-opacity-70 transition-opacity"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}

                    {/* Add more images button */}
                    {imagePreviewUrls.length < 5 && (
                      <div
                        className="border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:border-purple-400 transition-colors aspect-square"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <div className="text-center">
                          <ImagePlus size={24} className="mx-auto text-purple-500 mb-2" />
                          <span className="text-sm text-gray-500">Add More</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Image upload area - only show if no images yet */}
              {imagePreviewUrls.length === 0 && (
                <div
                  className="border-2 border-dashed border-gray-300 rounded-lg p-6 mb-4 text-center cursor-pointer hover:border-purple-400 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="flex justify-center mb-2">
                    <div className="bg-purple-100 p-3 rounded-full">
                      <Camera size={24} className="text-purple-600" />
                    </div>
                  </div>
                  <h4 className="font-medium mb-1">Ajouter des photos/vidéos</h4>
                  <p className="text-sm text-gray-500 mb-2">ou faites glisser-déposer</p>
                  <button className="bg-purple-100 hover:bg-purple-200 text-purple-700 px-4 py-2 rounded-md transition-colors font-medium">
                    Ajouter des médias
                  </button>
                </div>
              )}

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageChange}
                multiple
                accept="image/*"
                className="hidden"
              />

              {/* Action toolbar */}
              <div className="border border-gray-200 rounded-lg p-2 mb-4">
                <div className="text-sm font-medium text-gray-500 mb-2 px-2">Ajouter à votre publication</div>
                <div className="flex justify-between">
                  <button
                    className="p-2 text-purple-500 hover:bg-purple-50 rounded-md transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera size={20} />
                  </button>
                  <button className="p-2 text-purple-500 hover:bg-purple-50 rounded-md transition-colors">
                    <Video size={20} />
                  </button>
                  <button className="p-2 text-purple-500 hover:bg-purple-50 rounded-md transition-colors">
                    <Smile size={20} />
                  </button>
                  <button className="p-2 text-purple-500 hover:bg-purple-50 rounded-md transition-colors">
                    <MapPin size={20} />
                  </button>
                  <button className="p-2 text-purple-500 hover:bg-purple-50 rounded-md transition-colors">
                    <FileGif size={20} />
                  </button>
                  <button className="p-2 text-purple-500 hover:bg-purple-50 rounded-md transition-colors">
                    <MoreHorizontal size={20} />
                  </button>
                </div>
              </div>
            </div>

            {/* Submit button */}
            <div className="p-4 border-t">
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || (!postText.trim() && selectedImages.length === 0)}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={20} className="mr-2 animate-spin" />
                    Publication en cours...
                  </>
                ) : (
                  "Publier"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
