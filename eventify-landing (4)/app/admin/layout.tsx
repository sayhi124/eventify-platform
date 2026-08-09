"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { 
  Users, 
  Shield, 
  FileText, 
  BarChart2, 
  Star,
  LogOut,
  User as UserIcon
} from "lucide-react"
import AuthService from "@/services/auth-service"
import { useToast } from "@/components/ui/use-toast"
import ProfileService from "@/services/profile-service"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [adminProfile, setAdminProfile] = useState<any>(null)
  const [profileImage, setProfileImage] = useState<string | null>(null)

  const refreshProfileImage = async () => {
    try {
      const userDataString = localStorage.getItem("userData")
      if (userDataString) {
        const user = JSON.parse(userDataString)
        setAdminProfile(user)
        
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
      setAdminProfile(null)
      setProfileImage(null)
      console.error("Error fetching profile:", e)
    }
  }

  useEffect(() => {
    const checkAdminAccess = async () => {
      try {
        if (!AuthService.isAuthenticated()) {
          router.push("/")
          return
        }

        const isAdmin = await AuthService.hasRole("ADMIN")
        if (!isAdmin) {
          toast({
            title: "Access Denied",
            description: "You don't have permission to access the admin panel.",
            variant: "destructive",
          })
          router.push("/dashboard")
          return
        }
        setIsLoading(false)
      } catch (error) {
        console.error("Error checking admin access:", error)
        router.push("/")
      }
    }

    checkAdminAccess()
  }, [router, toast])

  useEffect(() => {
    // Initial fetch
    refreshProfileImage()

    // Set up interval to refresh every minute
    const intervalId = setInterval(refreshProfileImage, 60000)

    // Listen for profile image changes
    const handleProfileImageChange = () => {
      refreshProfileImage()
    }

    // Add event listener for profile image changes
    window.addEventListener('profileImageChanged', handleProfileImageChange)
    window.addEventListener('profileImageDeleted', handleProfileImageChange)

    return () => {
      clearInterval(intervalId)
      window.removeEventListener('profileImageChanged', handleProfileImageChange)
      window.removeEventListener('profileImageDeleted', handleProfileImageChange)
    }
  }, [])

  // Add visibility change listener to refresh when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshProfileImage()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b">
            <h1 className="text-2xl font-bold text-purple-600">Admin Panel</h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            <Link
              href="/admin/users"
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-purple-50 text-gray-700 hover:text-purple-600 transition-colors"
            >
              <Users className="w-5 h-5" />
              <span>User Management</span>
            </Link>
            <Link
              href="/admin/sponsor-management"
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-purple-50 text-gray-700 hover:text-purple-600 transition-colors"
            >
              <Shield className="w-5 h-5" />
              <span>Sponsor Management</span>
            </Link>
            <Link
              href="/admin/moderation"
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-purple-50 text-gray-700 hover:text-purple-600 transition-colors"
            >
              <FileText className="w-5 h-5" />
              <span>Content Moderation</span>
            </Link>
            <Link
              href="/admin/analytics"
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-purple-50 text-gray-700 hover:text-purple-600 transition-colors"
            >
              <BarChart2 className="w-5 h-5" />
              <span>Analytics</span>
            </Link>
            <Link
              href="/admin/feedback"
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-purple-50 text-gray-700 hover:text-purple-600 transition-colors"
            >
              <Star className="w-5 h-5" />
              <span>Feedback</span>
            </Link>
            {/* Profile Navigation */}
            <Link
              href="/admin/profile"
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-purple-50 text-gray-700 hover:text-purple-600 transition-colors mb-2"
            >
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={adminProfile?.name}
                  className="w-8 h-8 rounded-full object-cover border border-gray-200"
                />
              ) : adminProfile ? (
                <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium">
                    {adminProfile.name?.charAt(0).toUpperCase() || <UserIcon className="w-5 h-5" />}
                  </span>
                </div>
              ) : (
                <UserIcon className="w-8 h-8 text-gray-400" />
              )}
              <span>Profile</span>
            </Link>
          </nav>

          {/* Logout */}
          <div className="p-4 border-t">
            <button
              onClick={() => {
                AuthService.logout()
                router.push("/")
              }}
              className="flex items-center space-x-3 p-3 w-full rounded-lg hover:bg-red-50 text-gray-700 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {children}
      </div>
    </div>
  )
} 