"use client"

import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { Camera, Trash2, Pencil } from "lucide-react"
import { Card } from "@/components/ui/card"

export default function AdminProfilePage() {
  const [admin, setAdmin] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [imageUploading, setImageUploading] = useState(false)
  const [imageDeleting, setImageDeleting] = useState(false)
  const [profileImage, setProfileImage] = useState<string | null>(null)
  const [form, setForm] = useState({ name: "", email: "" })
  const [editMode, setEditMode] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    setLoading(true)
    try {
      const userDataString = localStorage.getItem("userData")
      if (userDataString) {
        const user = JSON.parse(userDataString)
        setAdmin(user)
        setForm({ name: user.name || "", email: user.email || "" })
        // Try to fetch profile image
        console.log("Fetching profile image for user:", user.id)
        const imgRes = await fetch(`http://localhost:9090/event/api/images/GetProfileImage/${user.id}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        })
        if (imgRes.ok) {
          const blob = await imgRes.blob()
          setProfileImage(URL.createObjectURL(blob))
          console.log("Profile image fetched successfully")
        } else {
          setProfileImage(null)
          console.log("No profile image found")
        }
      }
    } catch (e) {
      setAdmin(null)
      setProfileImage(null)
      console.error("Error fetching profile:", e)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!admin) return
    setSaving(true)
    try {
      const payload = {
        email: form.email,
        name: form.name
      }
      console.log("Updating profile with data:", payload)
      const response = await fetch(`http://localhost:9090/event/api/auth/update/${admin.id}`, {
        method: "PUT",
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      })
      console.log("Update profile response status:", response.status)
      if (!response.ok) throw new Error("Failed to update profile")
      const updated = await response.json()
      setAdmin(updated)
      localStorage.setItem("userData", JSON.stringify(updated))
      toast({ title: "Profile updated!" })
      setEditMode(false)
    } catch (e) {
      console.error("Error updating profile:", e)
      toast({ title: "Error", description: "Failed to update profile.", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!admin || !e.target.files || e.target.files.length === 0) return
    setImageUploading(true)
    try {
      const file = e.target.files[0]
      const formData = new FormData()
      formData.append("image", file)
      console.log("Uploading profile image for user:", admin.id)
      const response = await fetch(`http://localhost:9090/event/api/images/uploadProfileImage/${admin.id}`, {
        method: "POST",
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: formData
      })
      console.log("Upload image response status:", response.status)
      if (!response.ok) throw new Error("Failed to upload image")
      await fetchProfile()
      toast({ title: "Profile image updated!" })
    } catch (e) {
      console.error("Error uploading image:", e)
      toast({ title: "Error", description: "Failed to upload image.", variant: "destructive" })
    } finally {
      setImageUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleImageDelete = async () => {
    if (!admin) return
    if (!confirm("Are you sure you want to delete your profile image?")) return
    setImageDeleting(true)
    try {
      console.log("Deleting profile image for user:", admin.id)
      const response = await fetch(`http://localhost:9090/event/api/images/deleteProfileImage/${admin.id}`, {
        method: "DELETE",
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      console.log("Delete image response status:", response.status)
      if (!response.ok && response.status !== 204) throw new Error("Failed to delete image")
      await fetchProfile()
      toast({ title: "Profile image deleted!" })
    } catch (e) {
      console.error("Error deleting image:", e)
      toast({ title: "Error", description: "Failed to delete image.", variant: "destructive" })
    } finally {
      setImageDeleting(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]">Loading...</div>
  }

  return (
    <div className="max-w-lg mx-auto p-6 bg-white rounded-xl shadow-lg mt-8">
      <h2 className="text-3xl font-bold mb-6 text-gray-900">My Profile</h2>
      <div className="bg-gray-50 rounded-lg p-6 shadow mb-6">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Profile Information</h3>
        <div className="flex flex-col items-center mb-6">
          <div className="relative w-32 h-32 mb-2 group">
            {profileImage ? (
              <img src={profileImage} alt="Profile" className="w-32 h-32 rounded-full object-cover border-2 border-purple-400 shadow" />
            ) : (
              <div className="w-32 h-32 rounded-full bg-gradient-to-r from-purple-600 to-purple-800 flex items-center justify-center text-5xl text-white font-bold">
                {admin?.name?.charAt(0).toUpperCase() || "A"}
              </div>
            )}
            {/* Overlay icons */}
            <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
              <button
                type="button"
                className="bg-white/80 hover:bg-white text-gray-800 rounded-full p-2 shadow"
                onClick={() => fileInputRef.current?.click()}
                disabled={imageUploading}
                title="Upload profile image"
              >
                <Camera className="w-6 h-6" />
              </button>
              {profileImage && (
                <button
                  type="button"
                  className="bg-white/80 hover:bg-white text-red-600 rounded-full p-2 shadow"
                  onClick={handleImageDelete}
                  disabled={imageDeleting}
                  title="Delete profile image"
                >
                  <Trash2 className="w-6 h-6" />
                </button>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleImageUpload}
                disabled={imageUploading}
              />
            </div>
          </div>
        </div>
        <div className="border-t pt-6 mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-medium">Full Name</span>
            {editMode ? (
              <Input
                name="name"
                value={form.name}
                onChange={handleInputChange}
                className="w-2/3"
                required
              />
            ) : (
              <span className="text-gray-900 font-semibold flex items-center gap-2">{admin?.name}
                <button type="button" className="ml-1 text-gray-400 hover:text-purple-600" onClick={() => setEditMode(true)} title="Edit name">
                  <Pencil className="w-4 h-4" />
                </button>
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-medium">Email</span>
            {editMode ? (
              <Input
                name="email"
                value={form.email}
                onChange={handleInputChange}
                className="w-2/3"
                required
                type="email"
              />
            ) : (
              <span className="text-gray-900 font-semibold flex items-center gap-2">{admin?.email}
                <button type="button" className="ml-1 text-gray-400 hover:text-purple-600" onClick={() => setEditMode(true)} title="Edit email">
                  <Pencil className="w-4 h-4" />
                </button>
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-medium">Role</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 uppercase">
              {admin?.role || "USER"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 font-medium">Member Since</span>
            <span className="text-gray-900 font-semibold">
              {admin?.creationDate ? new Date(admin.creationDate).toLocaleDateString() : "-"}
            </span>
          </div>
        </div>
        {editMode && (
          <div className="flex justify-end mt-6 gap-2">
            <Button type="button" variant="outline" onClick={() => { setEditMode(false); setForm({ name: admin.name, email: admin.email }) }}>
              Cancel
            </Button>
            <Button type="button" className="bg-purple-600 hover:bg-purple-700" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        )}
      </div>
      
    </div>
  )
} 