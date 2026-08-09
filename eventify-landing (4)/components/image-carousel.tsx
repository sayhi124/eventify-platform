"use client"

import { useState } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface ImageCarouselProps {
  images: string[]
  alt: string
  className?: string
}

export function ImageCarousel({ images, alt, className }: ImageCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0)

  // Handle empty images array
  if (!images || images.length === 0) {
    return null
  }

  const goToPrevious = () => {
    const isFirstImage = currentIndex === 0
    const newIndex = isFirstImage ? images.length - 1 : currentIndex - 1
    setCurrentIndex(newIndex)
  }

  const goToNext = () => {
    const isLastImage = currentIndex === images.length - 1
    const newIndex = isLastImage ? 0 : currentIndex + 1
    setCurrentIndex(newIndex)
  }

  const goToSlide = (slideIndex: number) => {
    setCurrentIndex(slideIndex)
  }

  return (
    <div className={cn("relative w-full h-64 md:h-80 group", className)}>
      <div className="w-full h-full overflow-hidden rounded-md">
        <Image
          src={images[currentIndex] || "/placeholder.svg"}
          alt={`${alt} - image ${currentIndex + 1}`}
          fill
          className="object-cover transition-all duration-500 ease-in-out"
        />
      </div>

      {/* Navigation arrows */}
      {images.length > 1 && (
        <>
          <div className="absolute inset-0 flex items-center justify-between p-4">
            <button
              onClick={goToPrevious}
              className="p-1 rounded-full bg-black/30 text-white backdrop-blur-sm opacity-70 hover:opacity-100 transition-opacity"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              onClick={goToNext}
              className="p-1 rounded-full bg-black/30 text-white backdrop-blur-sm opacity-70 hover:opacity-100 transition-opacity"
              aria-label="Next image"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          {/* Indicator dots */}
          <div className="absolute bottom-0 left-0 right-0 flex justify-center p-2 bg-gradient-to-t from-black/60 to-transparent backdrop-blur-sm">
            <div className="flex space-x-2">
              {images.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    currentIndex === index ? "bg-white w-4" : "bg-white/50"
                  }`}
                  aria-label={`Go to image ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
