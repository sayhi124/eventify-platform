"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Calendar, User, Home, MessageCircle, LogOut, Menu, X, Search, Bell, Building2, Briefcase } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import AuthService, { type UserInfo } from "@/services/auth-service"
import { NotificationDropdown } from "@/components/notification-dropdown"
import { ProfileImage } from "@/components/profile-image"

export default function DashboardNavbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null)
  const [isPrincipal, setIsPrincipal] = useState(false)
  const [isSponsor, setIsSponsor] = useState(false)
  const router = useRouter()

  useEffect(() => {
    // Get current user info
    const fetchUserData = async () => {
      try {
        const user = await AuthService.getCurrentUser()
        setCurrentUser(user)

        // Check for different roles
        if (user) {
          // Check for PRINCIPAL role
          if (user.authorities && Array.isArray(user.authorities)) {
            setIsPrincipal(user.authorities.some((auth) => auth.authority === "ROLE_PRINCIPAL"))
            // Check for SPONSOR roles
            setIsSponsor(
              user.authorities.some(
                (auth) => auth.authority === "ROLE_SPONSOR" || auth.authority === "ROLE_SPONSOR_PENDING",
              ),
            )
          }
          // Then check role field directly
          else if (user.role === "ROLE_PRINCIPAL") {
            setIsPrincipal(true)
          } else if (user.role === "ROLE_SPONSOR" || user.role === "ROLE_SPONSOR_PENDING") {
            setIsSponsor(true)
          }

          // Also check token directly as a fallback
          const token = localStorage.getItem("token")
          if (token) {
            try {
              const decodedToken = AuthService.decodeToken(token)
              if (decodedToken) {
                if (decodedToken.role === "ROLE_PRINCIPAL") {
                  setIsPrincipal(true)
                } else if (decodedToken.role === "ROLE_SPONSOR" || decodedToken.role === "ROLE_SPONSOR_PENDING") {
                  setIsSponsor(true)
                }
              }
            } catch (error) {
              console.error("Error decoding token:", error)
            }
          }
        }
      } catch (error) {
        console.error("Error fetching user data:", error)
      }
    }

    fetchUserData()
  }, [])

  const handleLogout = () => {
    AuthService.logout()
    router.push("/")
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center">
          <Link href="/dashboard" className="flex items-center mr-6">
            <div className="w-10 h-10 mr-2 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
              <Calendar className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-purple-800">
              Eventify
            </span>
          </Link>

          {/* Desktop Search */}
          <div className="hidden md:flex relative max-w-md">
            <Input
              type="text"
              placeholder="Search events, posts, people..."
              className="pl-10 pr-4 py-2 w-full rounded-full border-gray-300 focus:border-purple-500 focus:ring-purple-500"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-1">
          <Link
            href="/dashboard"
            className="p-2 rounded-md text-gray-700 hover:bg-gray-100 hover:text-purple-700 transition-colors"
          >
            <Home className="w-5 h-5" />
          </Link>
          <Link
            href="/chats"
            className="p-2 rounded-md text-gray-700 hover:bg-gray-100 hover:text-purple-700 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
          </Link>

          {/* Role-specific navigation icons */}
          {isPrincipal && (
            <>
              <Link
                href="/organization"
                className="p-2 rounded-md text-gray-700 hover:bg-gray-100 hover:text-purple-700 transition-colors"
                title="Organization Management"
              >
                <Building2 className="w-5 h-5" />
              </Link>
              <Link
                href="/sponsorship"
                className="p-2 rounded-md text-gray-700 hover:bg-gray-100 hover:text-purple-700 transition-colors"
                title="Sponsorship Management"
              >
                <Briefcase className="w-5 h-5" />
              </Link>
            </>
          )}

          {isSponsor && (
            <Link
              href="/sponsorship"
              className="p-2 rounded-md text-gray-700 hover:bg-gray-100 hover:text-purple-700 transition-colors"
              title="Sponsorship Management"
            >
              <Briefcase className="w-5 h-5" />
            </Link>
          )}

          <Link
            href="/profile"
            className="p-2 rounded-md text-gray-700 hover:bg-gray-100 hover:text-purple-700 transition-colors"
          >
            <User className="w-5 h-5" />
          </Link>

          {/* Notification Dropdown */}
          {currentUser && <NotificationDropdown userId={currentUser.id} />}

          {/* User menu */}
          <div className="ml-2 flex items-center">
            {currentUser && (
              <div className="flex items-center">
                <Link href="/profile">
                  <ProfileImage userId={currentUser.id} name={currentUser.name} size="md" className="cursor-pointer" />
                </Link>
                <Button
                  variant="ghost"
                  className="ml-2 text-gray-700 hover:bg-gray-100 hover:text-purple-700"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Log Out
                </Button>
              </div>
            )}
          </div>
        </nav>

        {/* Mobile menu button */}
        <div className="md:hidden flex items-center">
          {currentUser && <NotificationDropdown userId={currentUser.id} />}
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t">
          {/* Mobile Search */}
          <div className="p-4 border-b">
            <div className="relative">
              <Input
                type="text"
                placeholder="Search..."
                className="pl-10 pr-4 py-2 w-full rounded-full border-gray-300"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
          </div>

          <div className="flex flex-col p-4 space-y-4">
            {currentUser && (
              <div className="flex items-center p-2 border-b border-gray-100 pb-4">
                <ProfileImage userId={currentUser.id} name={currentUser.name} size="lg" />
                <div className="ml-3">
                  <p className="font-medium">{currentUser.name}</p>
                  <p className="text-sm text-gray-500">{currentUser.email}</p>
                  {isPrincipal && <p className="text-xs text-purple-600 font-medium mt-1">Principal Organizer</p>}
                  {isSponsor && <p className="text-xs text-purple-600 font-medium mt-1">Sponsor</p>}
                </div>
              </div>
            )}

            <Link
              href="/dashboard"
              className="flex items-center p-2 rounded-md hover:bg-gray-100"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <Home className="w-5 h-5 mr-3 text-purple-600" />
              <span>Home</span>
            </Link>

            <Link
              href="/chats"
              className="flex items-center p-2 rounded-md hover:bg-gray-100"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <MessageCircle className="w-5 h-5 mr-3 text-purple-600" />
              <span>Chats</span>
            </Link>

            {/* Role-specific mobile menu items */}
            {isPrincipal && (
              <>
                <Link
                  href="/organization"
                  className="flex items-center p-2 rounded-md hover:bg-gray-100"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Building2 className="w-5 h-5 mr-3 text-purple-600" />
                  <span>Organization</span>
                </Link>
                <Link
                  href="/sponsorship"
                  className="flex items-center p-2 rounded-md hover:bg-gray-100"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Briefcase className="w-5 h-5 mr-3 text-purple-600" />
                  <span>Sponsorship</span>
                </Link>
              </>
            )}

            {isSponsor && (
              <Link
                href="/sponsorship"
                className="flex items-center p-2 rounded-md hover:bg-gray-100"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Briefcase className="w-5 h-5 mr-3 text-purple-600" />
                <span>Sponsorship</span>
              </Link>
            )}

            <Link
              href="/profile"
              className="flex items-center p-2 rounded-md hover:bg-gray-100"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <User className="w-5 h-5 mr-3 text-purple-600" />
              <span>Profile</span>
            </Link>

            <Link
              href="/notifications"
              className="flex items-center p-2 rounded-md hover:bg-gray-100"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <Bell className="w-5 h-5 mr-3 text-purple-600" />
              <span>Notifications</span>
            </Link>

            <div className="p-4">
              <Link href="/profile">
                <Button className="w-full bg-purple-600 hover:bg-purple-700">View Profile</Button>
              </Link>
            </div>

            <Button
              variant="ghost"
              className="flex items-center justify-start p-2 rounded-md hover:bg-gray-100 w-full"
              onClick={() => {
                handleLogout()
                setIsMobileMenuOpen(false)
              }}
            >
              <LogOut className="w-5 h-5 mr-3 text-purple-600" />
              <span>Log Out</span>
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
