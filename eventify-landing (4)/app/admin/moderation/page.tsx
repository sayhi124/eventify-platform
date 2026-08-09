"use client"

import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Trash2, MessageCircle, Calendar, Users, Filter } from "lucide-react"
import toast, { Toaster } from "react-hot-toast"

const TABS = [
  { key: "comments", label: "Comments", icon: MessageCircle },
  { key: "messages", label: "Messages", icon: Users },
]

export default function ModerationPage() {
  const [activeTab, setActiveTab] = useState("messages")
  const [messages, setMessages] = useState<any[]>([])
  const [comments, setComments] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [commentUserImages, setCommentUserImages] = useState<{ [userId: number]: string | null }>({})
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [eventFilter, setEventFilter] = useState<string>("")
  const [postFilter, setPostFilter] = useState<string>("")

  useEffect(() => {
    if (activeTab === "messages") fetchMessages()
    if (activeTab === "comments") fetchComments()
    // Add fetch for events as needed
  }, [activeTab])

  useEffect(() => {
    // Fetch profile images for all users in comments
    if (activeTab === "comments" && comments.length > 0) {
      comments.forEach(async (comment) => {
        const user = comment.user
        if (user && user.id && user.profileImage && !commentUserImages[user.id]) {
          try {
            const imgRes = await fetch(`http://localhost:9090/event/api/images/GetProfileImage/${user.id}`, {
              headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            })
            if (imgRes.ok) {
              const blob = await imgRes.blob()
              setCommentUserImages(prev => ({ ...prev, [user.id]: URL.createObjectURL(blob) }))
            } else {
              setCommentUserImages(prev => ({ ...prev, [user.id]: null }))
            }
          } catch {
            setCommentUserImages(prev => ({ ...prev, [user.id]: null }))
          }
        }
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments, activeTab])

  const fetchMessages = async () => {
    setLoading(true)
    try {
      const res = await fetch("http://localhost:9090/event/api/messages/getAllMessages", {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      if (!res.ok) throw new Error("Failed to fetch messages")
      const data = await res.json()
      setMessages(Array.isArray(data) ? data : [])
    } catch (e) {
      setMessages([])
      toast.error("Failed to fetch messages.")
    } finally {
      setLoading(false)
    }
  }

  const fetchComments = async () => {
    setLoading(true)
    try {
      const res = await fetch("http://localhost:9090/event/comments/GetAll", {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      if (!res.ok) throw new Error("Failed to fetch comments")
      const data = await res.json()
      setComments(Array.isArray(data) ? data : [])
    } catch (e) {
      setComments([])
      toast.error("Failed to fetch comments.")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this message?")) return
    try {
      const res = await fetch(`http://localhost:9090/event/api/messages/delete/${id}`, {
        method: "DELETE",
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      if (!res.ok && res.status !== 204) throw new Error("Failed to delete message")
      toast.success("Message deleted!")
      fetchMessages()
    } catch (e) {
      toast.error("Failed to delete message.")
    }
  }

  const handleDeleteComment = async (id: number) => {
    if (!confirm("Are you sure you want to delete this comment?")) return
    try {
      const res = await fetch(`http://localhost:9090/event/comments/${id}`, {
        method: "DELETE",
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      if (!res.ok && res.status !== 204) throw new Error("Failed to delete comment")
      toast.success("Comment deleted!")
      fetchComments()
    } catch (e) {
      toast.error("Failed to delete comment.")
    }
  }

  function filteredComments() {
    return comments.filter(comment => {
      const matchesRole = roleFilter === "all" || (comment.user?.role?.toUpperCase() === roleFilter)
      const matchesEvent = eventFilter === "" || (comment.post?.title?.toLowerCase().includes(eventFilter.toLowerCase()))
      const matchesPost = postFilter === "" || (comment.post?.title?.toLowerCase().includes(postFilter.toLowerCase()))
      return matchesRole && matchesEvent && matchesPost
    })
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      {/* Top Menu */}
      <div className="flex gap-2 mb-6">
        {TABS.map(tab => (
          <Button
            key={tab.key}
            variant={activeTab === tab.key ? "default" : "ghost"}
            className={`gap-2 px-4 py-2 rounded-lg ${activeTab === tab.key ? 'bg-purple-600 text-white' : 'text-gray-400'}`}
            onClick={() => setActiveTab(tab.key)}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </Button>
        ))}
      </div>
      {/* Messages Table */}
      {activeTab === "messages" && (
        <div className="border rounded-lg shadow-lg bg-white max-h-[600px] overflow-y-auto custom-scrollbar">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">Content</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">Sent Date</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">Sender</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-8">Loading...</td></tr>
              ) : messages.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-8 text-gray-500">No messages found</td></tr>
              ) : (
                messages.map(msg => (
                  <tr key={msg.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="py-3 px-4 text-gray-900 max-w-xs truncate">{msg.content}</td>
                    <td className="py-3 px-4 text-gray-700">{msg.sentDate ? new Date(msg.sentDate).toLocaleString() : '-'}</td>
                    <td className="py-3 px-4 text-gray-700">{msg.sender?.name || msg.sender?.email || '-'}</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleDelete(msg.id)}
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500 hover:bg-red-600 transition-colors shadow text-white focus:outline-none focus:ring-2 focus:ring-red-300"
                        title="Delete message"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
      {/* Comments Table */}
      {activeTab === "comments" && (
        <>
          {/* Filters */}
          <div className="flex items-center gap-4 mb-4">
            <span className="inline-flex items-center gap-2 text-gray-700 font-medium">
              <Filter className="w-5 h-5 text-purple-600" /> Filters
            </span>
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="border rounded px-2 py-1 text-sm bg-white"
            >
              <option value="all">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="PRINCIPAL">Principal</option>
              <option value="ORGANIZER">Organizer</option>
              <option value="SPONSOR">Sponsor</option>
              <option value="USER">User</option>
            </select>
            <input
              type="text"
              placeholder="Filter by event name..."
              value={eventFilter}
              onChange={e => setEventFilter(e.target.value)}
              className="border rounded px-2 py-1 text-sm bg-white"
            />
            <input
              type="text"
              placeholder="Filter by post name..."
              value={postFilter}
              onChange={e => setPostFilter(e.target.value)}
              className="border rounded px-2 py-1 text-sm bg-white"
            />
          </div>
          <div className="border rounded-lg shadow-lg bg-white max-h-[600px] overflow-y-auto custom-scrollbar">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">Body</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">Created</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">Event</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">User</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-8">Loading...</td></tr>
                ) : filteredComments().length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-gray-500">No comments found</td></tr>
                ) : (
                  filteredComments().map(comment => (
                    <tr key={comment.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="py-3 px-4 text-gray-900 max-w-xs truncate">{comment.body}</td>
                      <td className="py-3 px-4 text-gray-700">{comment.created ? new Date(comment.created).toLocaleDateString() : '-'}</td>
                      <td className="py-3 px-4 text-gray-700">{comment.post?.title || '-'}</td>
                      <td className="py-3 px-4 flex items-center gap-2">
                        {comment.user?.profileImage && commentUserImages[comment.user.id] !== undefined ? (
                          commentUserImages[comment.user.id] ? (
                            <img
                              src={commentUserImages[comment.user.id]}
                              alt={comment.user.name}
                              className="w-8 h-8 rounded-full object-cover border border-gray-200"
                            />
                          ) : (
                            <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
                              <span className="text-white font-medium">
                                {comment.user?.name?.charAt(0).toUpperCase() || '?'}
                              </span>
                            </div>
                          )
                        ) : (
                          <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
                            <span className="text-white font-medium">
                              {comment.user?.name?.charAt(0).toUpperCase() || '?'}
                            </span>
                          </div>
                        )}
                        <span className="text-gray-900 font-medium">{comment.user?.name || '-'}</span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500 hover:bg-red-600 transition-colors shadow text-white focus:outline-none focus:ring-2 focus:ring-red-300"
                          title="Delete comment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
      {/* Future: Add Events/Comments tabs here */}
      <Toaster position="top-right" />
    </div>
  )
} 