"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void
  onClose: () => void
}

// Common emoji sets
const EMOJI_SETS = {
  reactions: ["👍", "❤️", "😂", "😮", "😢", "👏", "🔥", "🎉", "🤔", "👎"],
  smileys: ["😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "😊", "😇", "🥰", "😍", "🤩", "😘"],
  gestures: ["👋", "👌", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇", "👍", "👎", "✊", "👊"],
  symbols: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "💔", "✨", "🔥", "💯", "💢", "💬", "👁️‍🗨️", "🗯️"],
}

export function EmojiPicker({ onEmojiSelect, onClose }: EmojiPickerProps) {
  const [activeSet, setActiveSet] = useState<keyof typeof EMOJI_SETS>("reactions")
  const pickerRef = useRef<HTMLDivElement>(null)

  // Close picker when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [onClose])

  return (
    <div
      ref={pickerRef}
      className="absolute bottom-full mb-2 bg-white rounded-lg shadow-lg border border-gray-200 w-64 z-10"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-2">
        <div className="grid grid-cols-5 gap-1">
          {EMOJI_SETS[activeSet].map((emoji) => (
            <Button
              key={emoji}
              variant="ghost"
              className="h-8 w-8 p-0 hover:bg-purple-100"
              onClick={() => {
                onEmojiSelect(emoji)
                onClose()
              }}
            >
              {emoji}
            </Button>
          ))}
        </div>

        <div className="flex border-t mt-2 pt-2">
          {(Object.keys(EMOJI_SETS) as Array<keyof typeof EMOJI_SETS>).map((set) => (
            <Button
              key={set}
              variant="ghost"
              size="sm"
              className={`text-xs px-2 py-1 h-auto ${activeSet === set ? "bg-purple-100 text-purple-700" : ""}`}
              onClick={() => setActiveSet(set)}
            >
              {set.charAt(0).toUpperCase() + set.slice(1)}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
