"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { toast } from "@/components/ui/use-toast"
import AuthService from "@/services/auth-service"
import { Toaster } from "@/components/ui/toaster"

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  mode: "signin" | "signup"
}

export default function AuthModal({ isOpen, onClose, mode }: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<string>(mode)
  const [signupStep, setSignupStep] = useState<number>(1)
  const [userType, setUserType] = useState<string | null>(null)
  const [organizerType, setOrganizerType] = useState<"principal" | "co-organizer">("principal")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  // Form states
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  })

  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  })

  const [sponsorForm, setSponsorForm] = useState({
    companyName: "",
    industry: "",
  })

  const [organizerForm, setOrganizerForm] = useState({
    organizationName: "",
    phoneNumber: "",
  })

  useEffect(() => {
    if (isOpen) {
      // Reset form states when modal opens
      setActiveTab(mode)
      setSignupStep(1)
      setUserType(null)
      setError(null)
    }
  }, [isOpen, mode])

  const handleTabChange = (value: string) => {
    setActiveTab(value)
    if (value === "signup") {
      setSignupStep(1)
      setUserType(null)
    }
    setError(null)
  }

  const handleUserTypeSelect = (type: string) => {
    setUserType(type)
    setSignupStep(2)
    setError(null)
  }

  const handleLoginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setLoginForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleUserFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setUserForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSponsorFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setSponsorForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleOrganizerFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setOrganizerForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      await AuthService.login({
        email: loginForm.email,
        password: loginForm.password,
      })

      toast({
        title: "Login successful",
        description: "You have been successfully logged in.",
      })

      onClose()

      // Redirect to dashboard after successful login
      router.push("/dashboard")
    } catch (error: any) {
      setError(error.response?.data?.message || error.response?.data || "Invalid email or password. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    // Validate passwords match
    if (userForm.password !== userForm.confirmPassword) {
      setError("Passwords do not match")
      setIsLoading(false)
      return
    }

    try {
      if (userType === "user") {
        await AuthService.registerUser({
          name: userForm.name,
          email: userForm.email,
          password: userForm.password,
        })
      } else if (userType === "sponsor") {
        await AuthService.registerSponsor({
          name: userForm.name,
          email: userForm.email,
          password: userForm.password,
          companyName: sponsorForm.companyName,
          industry: sponsorForm.industry,
        })
      } else if (userType === "organizer") {
        if (organizerType === "principal") {
          await AuthService.registerPrincipalOrganizer({
            name: userForm.name,
            email: userForm.email,
            password: userForm.password,
            organizationName: organizerForm.organizationName,
            phoneNumber: organizerForm.phoneNumber,
          })
        } else {
          await AuthService.registerCoOrganizer({
            name: userForm.name,
            email: userForm.email,
            password: userForm.password,
            organizationName: organizerForm.organizationName,
            phoneNumber: organizerForm.phoneNumber,
          })
        }
      }

      toast({
        title: "Registration successful",
        description: "Your account has been created. You can now log in.",
      })

      // Switch to login tab
      setActiveTab("signin")
      setSignupStep(1)
      setUserType(null)

      // Reset form fields
      setUserForm({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
      })
      setSponsorForm({
        companyName: "",
        industry: "",
      })
      setOrganizerForm({
        organizationName: "",
        phoneNumber: "",
      })
    } catch (error: any) {
      setError(error.response?.data?.message || error.response?.data || "Registration failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader className="relative">
            <DialogTitle className="text-2xl font-bold text-center">
              {activeTab === "signin" ? "Sign In" : "Sign Up"}
            </DialogTitle>
            <button
              onClick={onClose}
              className="absolute right-2 top-2 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
              type="button"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </button>
          </DialogHeader>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
              <span className="block sm:inline">{error}</span>
            </div>
          )}

          <Tabs defaultValue={mode} value={activeTab} onValueChange={handleTabChange}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="space-y-4 py-4">
              <form onSubmit={handleSignIn}>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="your@email.com"
                      value={loginForm.email}
                      onChange={handleLoginChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      value={loginForm.password}
                      onChange={handleLoginChange}
                      required
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="remember"
                        className="h-4 w-4 rounded border-gray-300 text-[#8a2be2] focus:ring-[#8a2be2]"
                      />
                      <Label htmlFor="remember" className="text-sm">
                        Remember me
                      </Label>
                    </div>
                    <a href="#" className="text-sm text-[#8a2be2] hover:underline">
                      Forgot password?
                    </a>
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-gradient-to-r from-[#8a2be2] to-[#9932cc] hover:opacity-90 text-white font-medium"
                    disabled={isLoading}
                  >
                    {isLoading ? "Signing In..." : "Sign In"}
                  </Button>
                </div>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="space-y-4 py-4">
              {signupStep === 1 ? (
                <div className="space-y-4">
                  <p className="text-center text-gray-600">I want to sign up as:</p>
                  <div className="grid grid-cols-3 gap-4">
                    <div
                      className={`p-4 border rounded-lg text-center cursor-pointer transition-colors ${
                        userType === "organizer"
                          ? "border-[#8a2be2] bg-purple-50 shadow-md"
                          : "hover:border-[#8a2be2] hover:shadow"
                      }`}
                      onClick={() => handleUserTypeSelect("organizer")}
                    >
                      <div className="w-12 h-12 bg-gradient-to-br from-[#8a2be2] to-[#9932cc] rounded-full flex items-center justify-center mx-auto mb-2">
                        <svg
                          className="w-6 h-6 text-white"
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
                      <h3 className="font-medium">Organizer</h3>
                      <p className="text-xs text-gray-500 mt-1">Create and manage events</p>
                    </div>

                    <div
                      className={`p-4 border rounded-lg text-center cursor-pointer transition-colors ${
                        userType === "sponsor"
                          ? "border-[#8a2be2] bg-purple-50 shadow-md"
                          : "hover:border-[#8a2be2] hover:shadow"
                      }`}
                      onClick={() => handleUserTypeSelect("sponsor")}
                    >
                      <div className="w-12 h-12 bg-gradient-to-br from-[#9932cc] to-[#8a2be2] rounded-full flex items-center justify-center mx-auto mb-2">
                        <svg
                          className="w-6 h-6 text-white"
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
                      <h3 className="font-medium">Sponsor</h3>
                      <p className="text-xs text-gray-500 mt-1">Support and sponsor events</p>
                    </div>

                    <div
                      className={`p-4 border rounded-lg text-center cursor-pointer transition-colors ${
                        userType === "user"
                          ? "border-[#8a2be2] bg-purple-50 shadow-md"
                          : "hover:border-[#8a2be2] hover:shadow"
                      }`}
                      onClick={() => handleUserTypeSelect("user")}
                    >
                      <div className="w-12 h-12 bg-gradient-to-br from-[#8a2be2] to-[#9932cc] rounded-full flex items-center justify-center mx-auto mb-2">
                        <svg
                          className="w-6 h-6 text-white"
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
                      <h3 className="font-medium">Participant</h3>
                      <p className="text-xs text-gray-500 mt-1">Discover and join events</p>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSignUp} className="space-y-4">
                  {/* Common fields for all user types */}
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      name="name"
                      type="text"
                      placeholder="Enter your name"
                      value={userForm.name}
                      onChange={handleUserFormChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      name="email"
                      type="email"
                      placeholder="your@email.com"
                      value={userForm.email}
                      onChange={handleUserFormChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      name="password"
                      type="password"
                      value={userForm.password}
                      onChange={handleUserFormChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-confirm-password">Confirm Password</Label>
                    <Input
                      id="signup-confirm-password"
                      name="confirmPassword"
                      type="password"
                      value={userForm.confirmPassword}
                      onChange={handleUserFormChange}
                      required
                    />
                  </div>

                  {/* Sponsor-specific fields */}
                  {userType === "sponsor" && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="company-name">Company Name</Label>
                        <Input
                          id="company-name"
                          name="companyName"
                          type="text"
                          placeholder="Acme Inc."
                          value={sponsorForm.companyName}
                          onChange={handleSponsorFormChange}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="industry">Industry</Label>
                        <Input
                          id="industry"
                          name="industry"
                          type="text"
                          placeholder="Technology"
                          value={sponsorForm.industry}
                          onChange={handleSponsorFormChange}
                          required
                        />
                      </div>
                    </>
                  )}

                  {/* Organizer-specific fields */}
                  {userType === "organizer" && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="organization-name">Organization Name</Label>
                        <Input
                          id="organization-name"
                          name="organizationName"
                          type="text"
                          placeholder="Event Masters"
                          value={organizerForm.organizationName}
                          onChange={handleOrganizerFormChange}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone-number">Phone Number</Label>
                        <Input
                          id="phone-number"
                          name="phoneNumber"
                          type="text"
                          placeholder="+1 (555) 123-4567"
                          value={organizerForm.phoneNumber}
                          onChange={handleOrganizerFormChange}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Organizer Type</Label>
                        <RadioGroup
                          defaultValue="principal"
                          value={organizerType}
                          onValueChange={(value) => setOrganizerType(value as "principal" | "co-organizer")}
                          className="mt-2"
                        >
                          <div className="flex items-center space-x-2 p-2 rounded hover:bg-gray-50">
                            <RadioGroupItem value="principal" id="principal" />
                            <Label htmlFor="principal" className="cursor-pointer">
                              Principal Organizer
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2 p-2 rounded hover:bg-gray-50">
                            <RadioGroupItem value="co-organizer" id="co-organizer" />
                            <Label htmlFor="co-organizer" className="cursor-pointer">
                              Co-Organizer
                            </Label>
                          </div>
                        </RadioGroup>
                      </div>
                    </>
                  )}

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="terms"
                      className="h-4 w-4 rounded border-gray-300 text-[#8a2be2] focus:ring-[#8a2be2]"
                      required
                    />
                    <Label htmlFor="terms" className="text-sm">
                      I agree to the{" "}
                      <a href="#" className="text-[#8a2be2] hover:underline">
                        Terms of Service
                      </a>{" "}
                      and{" "}
                      <a href="#" className="text-[#8a2be2] hover:underline">
                        Privacy Policy
                      </a>
                    </Label>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSignupStep(1)}
                      className="flex-1"
                      disabled={isLoading}
                    >
                      Back
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1 bg-gradient-to-r from-[#8a2be2] to-[#9932cc] hover:opacity-90 text-white font-medium"
                      disabled={isLoading}
                    >
                      {isLoading ? "Creating Account..." : "Create Account"}
                    </Button>
                  </div>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
      <Toaster />
    </>
  )
}
