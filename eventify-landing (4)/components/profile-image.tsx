"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { Camera, Trash } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import ProfileService from "@/services/profile-service"

interface ProfileImageProps {
  userId: number
  name: string
  size?: "sm" | "md" | "lg" | "xl"
  showControls?: boolean
  onImageClick?: () => void
  onDeleteClick?: () => void
  className?: string
}

export function ProfileImage({
  userId,
  name,
  size = "md",
  showControls = false,
  onImageClick,
  onDeleteClick,
  className = "",
}: ProfileImageProps) {
  const [profileImage, setProfileImage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Size mappings
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-16 h-16",
    xl: "w-32 h-32",
  }

  const iconSizes = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
    xl: "h-8 w-8",
  }

  const controlButtonSizes = {
    sm: "h-5 w-5",
    md: "h-6 w-6",
    lg: "h-8 w-8",
    xl: "h-10 w-10",
  }

  useEffect(() => {
    const fetchProfileImage = async () => {
      if (!userId) return

      setIsLoading(true)
      try {
        const imageUrl = await ProfileService.getProfileImage(userId)
        setProfileImage(imageUrl)
      } catch (error) {
        console.error("Error fetching profile image:", error)
        setProfileImage(null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchProfileImage()
  }, [userId])

  // If we have a profile image, render it in a rounded container
  if (profileImage) {
    return (
      <div className={`relative rounded-full overflow-hidden ${sizeClasses[size]} ${className}`} onClick={onImageClick}>
        <Image src={profileImage || "/placeholder.svg"} alt={name || "User"} fill className="object-cover" />

        {/* Overlay with controls on hover */}
        {showControls && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
            <div className="flex gap-2">
              {onImageClick && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onImageClick()
                  }}
                  className={`${controlButtonSizes[size]} rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/40 transition-colors`}
                >
                  <Camera className={`${iconSizes[size]} text-white`} />
                </button>
              )}

              {onDeleteClick && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onDeleteClick()
                  }}
                  className={`${controlButtonSizes[size]} rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-red-400/40 transition-colors`}
                >
                  <Trash className={`${iconSizes[size]} text-white`} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Fallback to Avatar component if no profile image
  return (
    <Avatar
      className={`${sizeClasses[size]} ${className} ${showControls && onImageClick ? "cursor-pointer" : ""}`}
      onClick={onImageClick}
    >
      <AvatarFallback className="bg-purple-100 text-purple-800">
        {name ? name.charAt(0).toUpperCase() : "U"}
      </AvatarFallback>

      {/* Show camera icon on hover if controls are enabled */}
      {showControls && onImageClick && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-full">
          <Camera className={`${iconSizes[size]} text-white`} />
        </div>
      )}
    </Avatar>
  )
}
