"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Calendar, X, ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import AuthModal from "@/components/auth-modal"
import EventService, { type Event } from "@/services/event-service"
import AuthService from "@/services/auth-service"
import { format } from "date-fns"

export default function LandingPage() {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin")
  const [events, setEvents] = useState<Event[]>([])
  const [feedbacks, setFeedbacks] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [scrollPosition, setScrollPosition] = useState(0)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const router = useRouter()

  const eventsContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Check authentication status with error handling
    const checkAuth = () => {
      try {
        // Clear any potentially corrupted tokens first
        const token = localStorage.getItem("token")
        if (token && (typeof token !== "string" || token.split(".").length !== 3)) {
          console.log("Removing invalid token")
          localStorage.removeItem("token")
          localStorage.removeItem("userData")
          return false
        }

        const isAuth = AuthService.isAuthenticated()
        setIsAuthenticated(isAuth)
        return isAuth
      } catch (error) {
        console.error("Authentication check failed:", error)
        // If authentication check fails, assume not authenticated
        setIsAuthenticated(false)
        // Clear potentially corrupted tokens
        localStorage.removeItem("token")
        localStorage.removeItem("userData")
        return false
      }
    }

    // If authenticated, redirect to dashboard
    const isAuth = checkAuth()
    if (isAuth) {
      router.push("/dashboard")
      return
    }

    // Fetch events
    const fetchEvents = async () => {
      setIsLoading(true)
      try {
        const data = await EventService.getAllEvents()
        setEvents(data || []) // Ensure we always have an array even if null is returned
        setError(null)
      } catch (err: any) {
        console.error("Failed to fetch events:", err)
        // More user-friendly error message
        setError("Unable to connect to the event server. Please check your connection or try again later.")
        // Set empty events array to avoid undefined errors
        setEvents([])
      } finally {
        setIsLoading(false)
      }
    }

    // Fetch feedbacks
    const fetchFeedbacks = async () => {
      setIsLoadingFeedback(true)
      try {
        const res = await fetch("http://localhost:9090/event/api/feedback/all")
        if (!res.ok) throw new Error("Failed to fetch feedback")
        const data = await res.json()
        // Filter out event-specific feedback and get only app feedback
        const appFeedbacks = Array.isArray(data) ? data.filter(fb => !fb.event) : []
        // Sort by rating (highest first) and take top 3
        const topFeedbacks = appFeedbacks
          .sort((a, b) => b.rating - a.rating)
          .slice(0, 3)
        setFeedbacks(topFeedbacks)
      } catch (error) {
        console.error("Error fetching feedbacks:", error)
        setFeedbacks([])
      } finally {
        setIsLoadingFeedback(false)
      }
    }

    fetchEvents()
    fetchFeedbacks()

    // Add parallax effect
    const handleScroll = () => {
      setScrollPosition(window.scrollY)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [router])

  const scrollEvents = (direction: "left" | "right") => {
    if (!eventsContainerRef.current) return

    const container = eventsContainerRef.current
    const scrollAmount = container.clientWidth * 0.8

    if (direction === "left") {
      container.scrollBy({ left: -scrollAmount, behavior: "smooth" })
    } else {
      container.scrollBy({ left: scrollAmount, behavior: "smooth" })
    }
  }

  const openSignIn = () => {
    setAuthMode("signin")
    setIsAuthModalOpen(true)
    setIsMobileMenuOpen(false)
  }

  const openSignUp = () => {
    setAuthMode("signup")
    setIsAuthModalOpen(true)
    setIsMobileMenuOpen(false)
  }

  const handleLogout = () => {
    try {
      AuthService.logout()
      setIsAuthenticated(false)
      window.location.reload()
    } catch (error) {
      console.error("Logout failed:", error)
      // Force logout even if there's an error
      localStorage.removeItem("token")
      localStorage.removeItem("userData")
      setIsAuthenticated(false)
      window.location.reload()
    }
  }

  const closeAuthModal = () => {
    setIsAuthModalOpen(false)
    // Check if user is now authenticated
    try {
      const isAuth = AuthService.isAuthenticated()
      setIsAuthenticated(isAuth)

      // If authenticated after closing modal, redirect to dashboard
      if (isAuth) {
        router.push("/dashboard")
      }
    } catch (error) {
      console.error("Authentication check failed after login:", error)
      setIsAuthenticated(false)
    }
  }

  // Format date for display
  const formatEventDate = (dateString: string) => {
    if (!dateString) return "Date TBA"

    try {
      const date = new Date(dateString)
      // Check if date is valid before formatting
      if (isNaN(date.getTime())) {
        return "Date TBA"
      }
      return format(date, "MMMM d, yyyy")
    } catch (error) {
      return "Date TBA"
    }
  }

  // Smooth scroll to section
  const scrollToSection = (sectionId: string) => {
    const section = document.getElementById(sectionId)
    if (section) {
      section.scrollIntoView({ behavior: "smooth" })
    }
    setIsMobileMenuOpen(false)
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Navigation */}
      <header className="w-full bg-gradient-to-r from-[#8a2be2] to-[#9932cc] text-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <div className="w-10 h-10 mr-2 bg-white/10 rounded-full flex items-center justify-center">
              <Calendar className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
              Eventify
            </span>
          </Link>
          <nav className="hidden md:flex items-center space-x-8">
            <button onClick={() => scrollToSection("home")} className="font-medium text-white hover:text-purple-200">
              HOME
            </button>
            <button
              onClick={() => scrollToSection("services")}
              className="font-medium text-white hover:text-purple-200"
            >
              SERVICES
            </button>
            <button onClick={() => scrollToSection("events")} className="font-medium text-white hover:text-purple-200">
              EVENTS
            </button>
            <button
              onClick={() => scrollToSection("testimonials")}
              className="font-medium text-white hover:text-purple-200"
            >
              INFOS
            </button>
            <button onClick={() => scrollToSection("contact")} className="font-medium text-white hover:text-purple-200">
              CONTACT
            </button>
          </nav>
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <Button
                  variant="outline"
                  className="text-white border-white bg-white/10 hover:bg-white hover:text-[#8a2be2]"
                  onClick={handleLogout}
                >
                  Log Out
                </Button>
                <Link href="/dashboard">
                  <Button className="bg-white text-[#8a2be2] hover:bg-purple-100">Dashboard</Button>
                </Link>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="text-white border-white bg-white/10 hover:bg-white hover:text-[#8a2be2]"
                  onClick={openSignIn}
                >
                  Sign In
                </Button>
                <Button className="bg-white text-[#8a2be2] hover:bg-purple-100" onClick={openSignUp}>
                  Sign Up
                </Button>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button variant="ghost" className="text-white p-1" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
                </svg>
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-gray-900/90 backdrop-blur-sm">
            <div className="flex flex-col h-full bg-[#8a2be2] w-4/5 max-w-sm p-6">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center">
                  <div className="w-8 h-8 mr-2 bg-white/10 rounded-full flex items-center justify-center">
                    <Calendar className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xl font-bold text-white">Eventify</span>
                </div>
                <Button variant="ghost" className="text-white p-1" onClick={() => setIsMobileMenuOpen(false)}>
                  <X className="h-6 w-6" />
                </Button>
              </div>

              <nav className="flex flex-col space-y-4 mb-8">
                <button
                  onClick={() => scrollToSection("home")}
                  className="text-white text-lg font-medium py-2 border-b border-white/10"
                >
                  HOME
                </button>
                <button
                  onClick={() => scrollToSection("services")}
                  className="text-white text-lg font-medium py-2 border-b border-white/10"
                >
                  SERVICES
                </button>
                <button
                  onClick={() => scrollToSection("events")}
                  className="text-white text-lg font-medium py-2 border-b border-white/10"
                >
                  EVENTS
                </button>
                <button
                  onClick={() => scrollToSection("testimonials")}
                  className="text-white text-lg font-medium py-2 border-b border-white/10"
                >
                  INFOS
                </button>
                <button
                  onClick={() => scrollToSection("contact")}
                  className="text-white text-lg font-medium py-2 border-b border-white/10"
                >
                  CONTACT
                </button>
              </nav>

              <div className="mt-auto space-y-4">
                {isAuthenticated ? (
                  <>
                    <Link href="/dashboard">
                      <Button className="w-full bg-white text-[#8a2be2]">Dashboard</Button>
                    </Link>
                    <Button
                      variant="outline"
                      className="w-full text-white border-white bg-white/10 hover:bg-white hover:text-[#8a2be2]"
                      onClick={handleLogout}
                    >
                      Log Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button className="w-full bg-white text-[#8a2be2]" onClick={openSignUp}>
                      Sign Up
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full text-white border-white bg-white/10 hover:bg-white hover:text-[#8a2be2]"
                      onClick={openSignIn}
                    >
                      Sign In
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-grow">
        {/* Hero Section */}
        <section
          id="home"
          className="relative min-h-[90vh] flex items-center justify-center overflow-hidden"
          style={{
            backgroundImage: `url('/hero-pattern.png')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#8a2be2]/90 to-[#9932cc]/90"
            style={{
              transform: `translateY(${scrollPosition * 0.5}px)`,
            }}
          ></div>
          <div className="container mx-auto px-4 relative z-10 text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              Connect <span className="text-purple-200">Events</span> and{" "}
              <span className="text-purple-200">People</span>
            </h1>
            <p className="text-xl md:text-2xl text-white/90 mb-8 max-w-3xl mx-auto">
              The ultimate platform that brings together event organizers, sponsors, and participants in one seamless
              ecosystem.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                className="bg-white text-[#8a2be2] hover:bg-purple-100 text-lg px-8 py-6"
                onClick={() => scrollToSection("events")}
              >
                Explore Events
              </Button>
              <Button
                variant="outline"
                className="text-white border-white bg-white/10 hover:bg-white hover:text-[#8a2be2] text-lg px-8 py-6"
                onClick={openSignUp}
              >
                Join Now
              </Button>
            </div>
          </div>
          <div
            className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent"
            style={{
              transform: `translateY(${scrollPosition * -0.2}px)`,
            }}
          ></div>
        </section>

        {/* Services Section */}
        <section id="services" className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-16 text-gray-900">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#8a2be2] to-[#9932cc]">
                One Platform
              </span>{" "}
              for All Your Event Needs
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Organizers */}
              <div className="bg-gray-50 rounded-xl p-8 shadow-md hover:shadow-lg transition-shadow">
                <div className="w-16 h-16 bg-gradient-to-br from-[#8a2be2] to-[#9932cc] rounded-full flex items-center justify-center mb-6 mx-auto">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-center mb-4">For Organizers</h3>
                <ul className="space-y-3 text-gray-600">
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Create and manage events with ease
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Connect with potential sponsors
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Promote events to a wider audience
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Track attendance and engagement
                  </li>
                </ul>
                <div className="mt-8 text-center">
                  <Button
                    variant="outline"
                    className="text-[#8a2be2] border-[#8a2be2] hover:bg-[#8a2be2] hover:text-white"
                    onClick={openSignUp}
                  >
                    Register as Organizer
                  </Button>
                </div>
              </div>

              {/* Sponsors */}
              <div className="bg-gray-50 rounded-xl p-8 shadow-md hover:shadow-lg transition-shadow">
                <div className="w-16 h-16 bg-gradient-to-br from-[#9932cc] to-[#8a2be2] rounded-full flex items-center justify-center mb-6 mx-auto">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    ></path>
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-center mb-4">For Sponsors</h3>
                <ul className="space-y-3 text-gray-600">
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Discover events that align with your brand
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Streamline sponsorship negotiations
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Measure ROI on sponsorship investments
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Enhance brand visibility and reach
                  </li>
                </ul>
                <div className="mt-8 text-center">
                  <Button
                    variant="outline"
                    className="text-[#8a2be2] border-[#8a2be2] hover:bg-[#8a2be2] hover:text-white"
                    onClick={openSignUp}
                  >
                    Register as Sponsor
                  </Button>
                </div>
              </div>

              {/* Participants */}
              <div className="bg-gray-50 rounded-xl p-8 shadow-md hover:shadow-lg transition-shadow">
                <div className="w-16 h-16 bg-gradient-to-br from-[#8a2be2] to-[#9932cc] rounded-full flex items-center justify-center mb-6 mx-auto">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    ></path>
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-center mb-4">For Participants</h3>
                <ul className="space-y-3 text-gray-600">
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Discover events tailored to your interests
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Register and manage tickets in one place
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Connect with other attendees
                  </li>
                  <li className="flex items-start">
                    <svg
                      className="w-5 h-5 text-[#8a2be2] mr-2 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Share experiences and provide feedback
                  </li>
                </ul>
                <div className="mt-8 text-center">
                  <Button
                    variant="outline"
                    className="text-[#8a2be2] border-[#8a2be2] hover:bg-[#8a2be2] hover:text-white"
                    onClick={openSignUp}
                  >
                    Register as Participant
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Events Section */}
        <section
          id="events"
          className="py-20 bg-gray-50"
          style={{
            backgroundImage: `url('/hero-pattern.png')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundAttachment: "fixed",
          }}
        >
          <div className="container mx-auto px-4">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 md:p-12 shadow-xl">
              <h2 className="text-3xl md:text-4xl font-bold text-center mb-16 text-gray-900">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#8a2be2] to-[#9932cc]">
                  Upcoming
                </span>{" "}
                Events
              </h2>

              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {[1, 2, 3].map((_, index) => (
                    <div key={index} className="bg-white rounded-xl shadow-md overflow-hidden animate-pulse">
                      <div className="h-48 bg-gray-200"></div>
                      <div className="p-6 space-y-4">
                        <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                        <div className="h-4 bg-gray-200 rounded w-full"></div>
                        <div className="h-10 bg-gray-200 rounded w-1/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="text-center py-10">
                  <div className="text-red-500 mb-4">{error}</div>
                  <Button
                    variant="outline"
                    className="text-[#8a2be2] border-[#8a2be2] hover:bg-[#8a2be2] hover:text-white"
                    onClick={() => window.location.reload()}
                  >
                    Retry
                  </Button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <div
                      className="flex space-x-6 overflow-x-auto pb-8 scrollbar-hide"
                      ref={eventsContainerRef}
                      style={{ scrollBehavior: "smooth" }}
                    >
                      {events.length === 0 ? (
                        <div className="text-center py-10 w-full">
                          <p className="text-gray-500 mb-4">No events found</p>
                          <Button
                            variant="outline"
                            className="text-[#8a2be2] border-[#8a2be2] hover:bg-[#8a2be2] hover:text-white"
                            onClick={openSignUp}
                          >
                            Create an Event
                          </Button>
                        </div>
                      ) : (
                        events.map((event, index) => (
                          <div
                            key={event.id || index}
                            className="w-[350px] bg-white rounded-xl shadow-md overflow-hidden flex-shrink-0 transition-transform hover:scale-[1.02]"
                          >
                            <div className="relative h-48">
                              {event.eventImages && event.eventImages.length > 0 ? (
                              <Image
                                  src={`data:${event.eventImages[0].type};base64,${event.eventImages[0].data}`}
                                alt={event.titre || "Event"}
                                fill
                                className="object-cover"
                              />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-r from-purple-600 to-purple-800 flex items-center justify-center">
                                  <Calendar className="h-12 w-12 text-white/50" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                              <div className="absolute bottom-4 left-4 right-4">
                                <div className="text-white font-bold text-xl">{event.titre}</div>
                                <div className="text-white/80 text-sm">{formatEventDate(event.date)}</div>
                              </div>
                            </div>
                            <div className="p-6">
                              <p className="text-gray-600 mb-4 line-clamp-2">{event.description}</p>
                              <div className="flex items-center text-gray-500 text-sm mb-4">
                                <svg
                                  className="w-4 h-4 mr-1"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                  ></path>
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                  ></path>
                                </svg>
                                {event.lieu}
                              </div>
                              <Button
                                variant="outline"
                                className="text-[#8a2be2] border-[#8a2be2] hover:bg-[#8a2be2] hover:text-white"
                                onClick={openSignIn}
                              >
                                View Details
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {events.length > 0 && (
                      <div className="flex justify-center mt-8 space-x-4">
                        <Button
                          variant="outline"
                          size="icon"
                          className="rounded-full"
                          onClick={() => scrollEvents("left")}
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="rounded-full"
                          onClick={() => scrollEvents("right")}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="text-center mt-12">
                    <Button
                      className="bg-gradient-to-r from-[#8a2be2] to-[#9932cc] hover:opacity-90 text-white"
                      onClick={openSignUp}
                    >
                      Explore All Events <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section id="testimonials" className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-16 text-gray-900">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#8a2be2] to-[#9932cc]">
                What People
              </span>{" "}
              Are Saying
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {isLoadingFeedback ? (
                // Loading state
                Array(3).fill(0).map((_, index) => (
                  <div key={index} className="bg-gray-50 rounded-xl p-8 shadow-md relative">
                    <div className="animate-pulse">
                      <div className="h-12 w-12 bg-gray-200 rounded-full mx-auto mb-4"></div>
                      <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto mb-4"></div>
                      <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                      <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                      <div className="h-4 bg-gray-200 rounded w-2/3 mx-auto"></div>
                  </div>
                </div>
                ))
              ) : feedbacks.length === 0 ? (
                // No feedback state
                <div className="col-span-3 text-center py-8">
                  <p className="text-gray-500">No feedback available yet.</p>
                </div>
              ) : (
                // Feedback cards
                feedbacks.map((feedback, index) => (
                  <div 
                    key={feedback.id} 
                    className="bg-gray-50 rounded-xl p-8 shadow-md relative transform transition-all duration-300 hover:scale-105 hover:shadow-xl group"
                  >
                    <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 transition-transform duration-300 group-hover:scale-110">
                      {feedback.user?.profileImage ? (
                        <div className="relative w-12 h-12 rounded-full overflow-hidden border-4 border-white shadow-lg transition-transform duration-300 group-hover:rotate-6">
                          <img
                            src={`data:${feedback.user.profileImage.type};base64,${feedback.user.profileImage.data}`}
                            alt={feedback.user?.name || 'User'}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              target.parentElement?.classList.add('bg-gradient-to-r', 'from-[#8a2be2]', 'to-[#9932cc]', 'flex', 'items-center', 'justify-center');
                              const fallback = document.createElement('span');
                              fallback.className = 'text-white font-medium text-lg';
                              fallback.textContent = feedback.user?.name?.charAt(0)?.toUpperCase() || 'U';
                              target.parentElement?.appendChild(fallback);
                            }}
                      />
                  </div>
                      ) : (
                        <div className="w-12 h-12 rounded-full border-4 border-white bg-gradient-to-r from-[#8a2be2] to-[#9932cc] flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:rotate-6">
                          <span className="text-white font-medium text-lg">
                            {feedback.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                          </span>
                </div>
                      )}
                </div>
                <div className="pt-6">
                  <div className="flex justify-center mb-4">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                            className={`h-5 w-5 transition-colors duration-300 ${
                              star <= feedback.rating 
                                ? "text-yellow-400 fill-yellow-400 group-hover:text-yellow-500 group-hover:fill-yellow-500" 
                                : "text-gray-300"
                            }`}
                      />
                    ))}
                  </div>
                      <div className="relative">
                        <div className="absolute -left-4 top-0 text-4xl text-purple-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300">"</div>
                        <p className="text-gray-600 text-center mb-4 relative z-10 transition-colors duration-300 group-hover:text-gray-800">
                          {feedback.message}
                        </p>
                        <div className="absolute -right-4 bottom-0 text-4xl text-purple-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300">"</div>
                </div>
                      <div className="mt-6 pt-4 border-t border-gray-200">
                        <p className="text-center font-medium text-gray-900 transition-colors duration-300 group-hover:text-purple-600">
                          {feedback.user?.name || 'Anonymous User'}
                        </p>
                        <p className="text-center text-sm text-gray-500 transition-colors duration-300 group-hover:text-gray-700">
                          {feedback.user?.role || 'User'}
                        </p>
                </div>
              </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section
          className="py-20 relative"
          style={{
            backgroundImage: `url('/cta-pattern.png')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#8a2be2]/90 to-[#9932cc]/90"></div>
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                Ready to Transform Your Event Experience?
              </h2>
              <p className="text-xl text-white/90 mb-8">
                Join thousands of organizers, sponsors, and participants who are already using Eventify to create
                memorable experiences.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button className="bg-white text-[#8a2be2] hover:bg-purple-100 text-lg px-8 py-6" onClick={openSignUp}>
                  Get Started Now
                </Button>
                <Button
                  variant="outline"
                  className="text-white border-white bg-white/10 hover:bg-white hover:text-[#8a2be2] text-lg px-8 py-6"
                  onClick={() => scrollToSection("contact")}
                >
                  Contact Us
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contact" className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 mr-2 bg-white/10 rounded-full flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <span className="text-2xl font-bold">Eventify</span>
              </div>
              <p className="text-gray-400 mb-4">
                The ultimate platform that brings together event organizers, sponsors, and participants in one seamless
                ecosystem.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-white">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M23.954 4.569c-.885.389-1.83.654-2.825.775 1.014-.611 1.794-1.574 2.163-2.723-.951.555-2.005.959-3.127 1.184-.896-.959-2.173-1.559-3.591-1.559-2.717 0-4.92 2.203-4.92 4.917 0 .39.045.765.127 1.124-4.09-.193-7.715-2.157-10.141-5.126-.427.722-.666 1.561-.666 2.475 0 1.71.87 3.213 2.188 4.096-.807-.026-1.566-.248-2.228-.616v.061c0 2.385 1.693 4.374 3.946 4.827-.413.111-.849.171-1.296.171-.314 0-.615-.03-.916-.086.631 1.953 2.445 3.377 4.604 3.417-1.68 1.319-3.809 2.105-6.102 2.105-.39 0-.779-.023-1.17-.067 2.189 1.394 4.768 2.209 7.557 2.209 9.054 0 14-7.503 14-14v-.617c.961-.689 1.8-1.56 2.46-2.548l-.047-.02z" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.668-.069 4.948-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                  </svg>
                </a>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Services
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Events
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Blog
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-bold mb-4">Contact Us</h3>
              <ul className="space-y-2">
                <li className="flex items-start">
                  <svg
                    className="w-5 h-5 text-gray-400 mr-2 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    ></path>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    ></path>
                  </svg>
                  <span className="text-gray-400">123 Event Street, San Francisco, CA 94103</span>
                </li>
                <li className="flex items-start">
                  <svg
                    className="w-5 h-5 text-gray-400 mr-2 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    ></path>
                  </svg>
                  <span className="text-gray-400">+1 (555) 123-4567</span>
                </li>
                <li className="flex items-start">
                  <svg
                    className="w-5 h-5 text-gray-400 mr-2 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    ></path>
                  </svg>
                  <span className="text-gray-400">info@eventify.com</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} mode={authMode} />
    </div>
  )
}
