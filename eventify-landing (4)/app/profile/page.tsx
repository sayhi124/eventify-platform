"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Edit, Save, X, AlertCircle, Loader2, Trash2, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import AuthService, { type UserInfo, type SponsorInfo } from "@/services/auth-service"
import type { Event as AuthEvent } from "@/services/auth-service"
import type { Event as EventServiceEvent } from "@/services/event-service"
import ProfileService from "@/services/profile-service"
import { UserEvents } from "@/components/profile/user-events"
import { UserGroups } from "@/components/profile/user-groups"
import { UserFeedback } from "@/components/profile/user-feedback"
import { ProfileImage } from "@/components/profile-image"
import SponsorService from "@/services/sponsor-service"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import EventService from "@/services/event-service"

// Extended UserInfo interface to include events and sponsor logo
interface ExtendedUserInfo extends Omit<UserInfo, 'events'> {
  events?: AuthEvent[]
  sponsorLogo?: string
  companyName?: string
  industry?: string
  website?: string
  contactPhone?: string
}

export default function ProfilePage() {
  const [user, setUser] = useState<ExtendedUserInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [editedName, setEditedName] = useState("")
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [events, setEvents] = useState<AuthEvent[]>([])
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  // Add a new state variable to track the number of groups
  const [groupCount, setGroupCount] = useState(0)

  // Add a function to update the group count that we can pass to the UserGroups component
  const updateGroupCount = (count: number) => {
    setGroupCount(count)
  }

  // Add a state to force refresh the profile image
  const [profileImageKey, setProfileImageKey] = useState(0)

  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null)
  const [showDeleteLogoDialog, setShowDeleteLogoDialog] = useState(false)
  const logoFileInputRef = useRef<HTMLInputElement>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  const [showSponsorEditDialog, setShowSponsorEditDialog] = useState(false)
  const [isUpdatingSponsor, setIsUpdatingSponsor] = useState(false)
  const [sponsorDetails, setSponsorDetails] = useState({
    companyName: '',
    industry: '',
    website: '',
    contactPhone: ''
  })
  const [sponsorUpdateError, setSponsorUpdateError] = useState<string | null>(null)
  const [sponsorInfo, setSponsorInfo] = useState<SponsorInfo | null>(null)

  // Add a function to refresh user data
  const refreshUserData = async () => {
    try {
      // Get fresh user data from API using email
      const token = localStorage.getItem("token")
      if (!token) {
        throw new Error("No token found")
      }

      const decoded = AuthService.decodeToken(token)
      if (!decoded || !decoded.sub) {
        throw new Error("Invalid token")
      }

      const email = decoded.sub
      const response = await fetch(`http://localhost:9090/event/api/auth/email/${email}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error("Failed to fetch user data")
      }

      const userData = await response.json()
      
      // Ensure events array is properly formatted
      const formattedUserData = {
        ...userData,
        events: userData.events?.map((event: any) => ({
          id: event.id,
          titre: event.titre,
          date: event.date,
          lieu: event.lieu,
          description: event.description,
          eventImages: event.eventImages?.map((img: any) => ({
            id: img.id,
            name: img.name,
            type: img.type,
            data: img.data
          }))
        })) || []
      }

      setUser(formattedUserData)
      setEditedName(formattedUserData.name)
      setEvents(formattedUserData.events)

      // Refresh sponsor info if user is a sponsor
      if (formattedUserData.role === "SPONSOR") {
        const sponsorData = await SponsorService.getSponsorByUserId(formattedUserData.id)
        setSponsorInfo(sponsorData)
        
        // Set sponsor details in the form
        if (sponsorData) {
          setSponsorDetails({
            companyName: sponsorData.companyName || '',
            industry: sponsorData.industry || '',
            website: sponsorData.website || '',
            contactPhone: sponsorData.contactPhone || ''
          })
        }

        // Refresh sponsor logo
        const sponsorId = await SponsorService.getSponsorId(formattedUserData.id)
        const logo = await SponsorService.getLogo(sponsorId)
        setLogoUrl(logo)
      }
    } catch (error) {
      console.error("Error refreshing user data:", error)
      toast({
        title: "Error",
        description: "Failed to refresh profile data. Please try again later.",
        variant: "destructive",
      })
    }
  }

  // Initial data fetch
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setIsLoading(true)
        await refreshUserData()
      } catch (error) {
        console.error("Error fetching user data:", error)
        toast({
          title: "Error",
          description: "Failed to load user profile. Please try again later.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchUserData()
  }, [])

  // Add periodic refresh
  useEffect(() => {
    // Refresh every 30 seconds
    const refreshInterval = setInterval(refreshUserData, 30000)

    // Cleanup interval on component unmount
    return () => clearInterval(refreshInterval)
  }, [])

  // Add event listener for visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshUserData()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  const handleEditProfile = () => {
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setEditedName(user?.name || "")
  }

  const handleSaveProfile = async () => {
    if (!user) return

    try {
      const response = await fetch(`http://localhost:9090/event/api/auth/update/${user.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          name: editedName,
          email: user.email
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update profile")
      }

      const updatedUser = await response.json()
      setUser(updatedUser)
      setIsEditing(false)
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      })
    } catch (error) {
      console.error("Error updating profile:", error)
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again later.",
        variant: "destructive",
      })
    }
  }

  const handleProfileImageClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !user?.id) return

    try {
      setIsUploading(true)
      setUploadError(null)

      // Handle file name with spaces or special characters
      const safeFile = new File([file], encodeURIComponent(file.name), {
        type: file.type,
      })

      const success = await ProfileService.uploadProfileImage(user.id, safeFile)

      if (success) {
        // Force refresh the profile image by updating the key
        setProfileImageKey((prev) => prev + 1)

        toast({
          title: "Success",
          description: "Profile image uploaded successfully.",
        })
      } else {
        throw new Error("Failed to upload profile image")
      }
    } catch (error) {
      console.error("Error uploading profile image:", error)
      setUploadError("Failed to upload image. Please try a different image or try again later.")
      toast({
        title: "Error",
        description: "Failed to upload profile image. Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsUploading(false)
      // Clear the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const handleDeleteProfileImage = async () => {
    if (!user?.id) return
    setShowDeleteDialog(false)

    try {
      setIsUploading(true)

      const success = await ProfileService.deleteProfileImage(user.id)

      if (success) {
        // Force refresh the profile image by updating the key
        setProfileImageKey((prev) => prev + 1)

        toast({
          title: "Success",
          description: "Profile image deleted successfully.",
        })
      } else {
        throw new Error("Failed to delete profile image")
      }
    } catch (error) {
      console.error("Error deleting profile image:", error)
      toast({
        title: "Error",
        description: "Failed to delete profile image. Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleLogoClick = () => {
    logoFileInputRef.current?.click()
  }

  const handleLogoFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !user?.id) return

    try {
      setIsUploadingLogo(true)
      setLogoUploadError(null)

      const success = await SponsorService.uploadLogo(user.id, file)

      if (success) {
        toast({
          title: "Success",
          description: "Sponsor logo uploaded successfully.",
        })
        // Refresh logo
        const sponsorId = await SponsorService.getSponsorId(user.id)
        const logo = await SponsorService.getLogo(sponsorId)
        setLogoUrl(logo)
      }
    } catch (error: any) {
      console.error("Error uploading sponsor logo:", error)
      setLogoUploadError(error.message || "Failed to upload logo. Please try again later.")
      toast({
        title: "Error",
        description: error.message || "Failed to upload sponsor logo. Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsUploadingLogo(false)
      if (logoFileInputRef.current) {
        logoFileInputRef.current.value = ""
      }
    }
  }

  const handleDeleteLogo = async () => {
    if (!user?.id) return
    setShowDeleteLogoDialog(false)

    try {
      setIsUploadingLogo(true)
      const success = await SponsorService.deleteLogo(user.id)

      if (success) {
        toast({
          title: "Success",
          description: "Sponsor logo deleted successfully.",
        })
        setLogoUrl(null)
      }
    } catch (error) {
      console.error("Error deleting sponsor logo:", error)
      toast({
        title: "Error",
        description: "Failed to delete sponsor logo. Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsUploadingLogo(false)
    }
  }

  const handleUpdateSponsorDetails = async () => {
    if (!user?.id) return

    try {
      setIsUpdatingSponsor(true)
      setSponsorUpdateError(null)

      const sponsorId = await SponsorService.getSponsorId(user.id)
      const success = await SponsorService.updateSponsorDetails(sponsorId, sponsorDetails)

      if (success) {
        // Refresh sponsor data
        const updatedSponsorData = await SponsorService.getSponsorByUserId(user.id)
        setSponsorInfo(updatedSponsorData)
        
        toast({
          title: "Success",
          description: "Sponsor details updated successfully.",
        })
        setShowSponsorEditDialog(false)
      }
    } catch (error: any) {
      console.error("Error updating sponsor details:", error)
      setSponsorUpdateError(error.message || "Failed to update sponsor details")
      toast({
        title: "Error",
        description: error.message || "Failed to update sponsor details. Please try again later.",
        variant: "destructive",
      })
    } finally {
      setIsUpdatingSponsor(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="h-12 w-12 animate-spin text-purple-600" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">User Not Found</h2>
        <p className="text-gray-600 mb-6">Unable to load user profile. Please try again later.</p>
        <Button onClick={() => router.push("/dashboard")}>Return to Dashboard</Button>
      </div>
    )
  }

  // Ensure we have a valid events array for display
  const eventsToDisplay = Array.isArray(events) ? events.slice(0, 3) : []

  return (
    <div className="container mx-auto py-6 px-4">
      <h1 className="text-3xl font-bold mb-6">My Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - User Info */}
        <div className="lg:col-span-1">
          <Card className="h-full">
            <CardHeader className="pb-4">
              <CardTitle>Profile Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Profile Image */}
              <div className="flex flex-col items-center">
                <div className="relative mb-4">
                  {isUploading ? (
                    <div className="w-32 h-32 rounded-full flex items-center justify-center bg-gray-100">
                      <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                    </div>
                  ) : (
                    <ProfileImage
                      key={profileImageKey}
                      userId={user.id}
                      name={user.name}
                      size="xl"
                      showControls={true}
                      onImageClick={handleProfileImageClick}
                      onDeleteClick={() => setShowDeleteDialog(true)}
                      className="border-4 border-white shadow-md"
                    />
                  )}

                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={isUploading}
                  />
                </div>

                {uploadError && (
                  <Alert variant="destructive" className="mt-2">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{uploadError}</AlertDescription>
                  </Alert>
                )}
              </div>

              <Separator />

              {/* User Details */}
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500 block mb-1">Full Name</label>
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <Input value={editedName} onChange={(e) => setEditedName(e.target.value)} className="flex-1" />
                      <Button size="icon" variant="ghost" onClick={handleSaveProfile}>
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={handleCancelEdit}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{user.name}</p>
                      <Button size="icon" variant="ghost" onClick={handleEditProfile}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500 block mb-1">Email</label>
                  <p className="font-medium">{user.email}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500 block mb-1">Role</label>
                  <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                    {user.role}
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500 block mb-1">Member Since</label>
                  <p>{new Date(user.creationDate).toLocaleDateString()}</p>
                </div>
              </div>

              <Separator />

              {/* Sponsor Details - Only for SPONSOR role */}
              {user.role === "SPONSOR" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">Sponsor Details</h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSponsorDetails({
                          companyName: sponsorInfo?.companyName || '',
                          industry: sponsorInfo?.industry || '',
                          website: sponsorInfo?.website || '',
                          contactPhone: sponsorInfo?.contactPhone || ''
                        })
                        setShowSponsorEditDialog(true)
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-500 block mb-1">Company Name</label>
                      <p className="font-medium">{sponsorInfo?.companyName || 'Not set'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 block mb-1">Industry</label>
                      <p className="font-medium">{sponsorInfo?.industry || 'Not set'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 block mb-1">Website</label>
                      <p className="font-medium">{sponsorInfo?.website || 'Not set'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 block mb-1">Contact Phone</label>
                      <p className="font-medium">{sponsorInfo?.contactPhone || 'Not set'}</p>
                    </div>
                  </div>
                </div>
              )}

              <Separator />

              {/* Sponsor Logo Section - Only for SPONSOR role */}
              {user.role === "SPONSOR" && (
                <div>
                  <h3 className="font-medium mb-3">Sponsor Logo</h3>
                  <div className="flex flex-col items-center">
                    <div className="relative mb-4">
                      {isUploadingLogo ? (
                        <div className="w-32 h-32 rounded-lg flex items-center justify-center bg-gray-100">
                          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                        </div>
                      ) : (
                        <div className="relative">
                          {logoUrl ? (
                            <img
                              src={logoUrl}
                              alt="Sponsor Logo"
                              className="w-32 h-32 rounded-lg object-cover border-4 border-white shadow-md cursor-pointer"
                              onClick={handleLogoClick}
                            />
                          ) : (
                            <div
                              className="w-32 h-32 rounded-lg bg-gray-100 flex items-center justify-center cursor-pointer hover:bg-gray-200 transition-colors"
                              onClick={handleLogoClick}
                            >
                              <span className="text-gray-400">Add Logo</span>
                            </div>
                          )}
                          {logoUrl && (
                            <button
                              onClick={() => setShowDeleteLogoDialog(true)}
                              className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      )}

                      <input
                        type="file"
                        ref={logoFileInputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={handleLogoFileChange}
                        disabled={isUploadingLogo}
                      />
                    </div>

                    {logoUploadError && (
                      <Alert variant="destructive" className="mt-2">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{logoUploadError}</AlertDescription>
                      </Alert>
                    )}
                  </div>
                </div>
              )}

              <Separator />

              {/* Activity Summary */}
              <div>
                <h3 className="font-medium mb-3">Activity Summary</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-purple-50 p-3 rounded-lg">
                    <p className="text-sm font-medium text-purple-700">Events</p>
                    <p className="text-2xl font-bold text-purple-900">{events.length}</p>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm font-medium text-blue-700">Groups</p>
                    <p className="text-2xl font-bold text-blue-900">{groupCount}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Events, Groups, Feedback */}
        <div className="lg:col-span-2 space-y-6">
          {/* Events Section */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between">
                <span>My Events</span>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={refreshUserData}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Refresh
                  </Button>
                <Button variant="link" className="text-purple-600" onClick={() => router.push("/dashboard")}>
                  View All
                </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] overflow-y-auto pr-1 custom-scrollbar">
                <UserEvents 
                  userId={user?.id} 
                  events={eventsToDisplay} 
                  showAll={false} 
                  onEventUpdate={refreshUserData} 
                />
              </div>
            </CardContent>
          </Card>

          {/* Groups Section */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>My Groups</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                <UserGroups userId={user.id} onGroupsLoaded={updateGroupCount} />
              </div>
            </CardContent>
          </Card>

          {/* Feedback Section */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>My Feedback</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[350px] overflow-y-auto pr-1 custom-scrollbar">
                <UserFeedback userId={user.id} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Delete Profile Image Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Profile Picture</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove your profile picture? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProfileImage}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Logo Dialog */}
      <AlertDialog open={showDeleteLogoDialog} onOpenChange={setShowDeleteLogoDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Sponsor Logo</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove your sponsor logo? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteLogo}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Sponsor Details Edit Dialog */}
      <Dialog open={showSponsorEditDialog} onOpenChange={setShowSponsorEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Sponsor Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company Name</Label>
              <Input
                id="companyName"
                value={sponsorDetails.companyName}
                onChange={(e) => setSponsorDetails(prev => ({ ...prev, companyName: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Input
                id="industry"
                value={sponsorDetails.industry}
                onChange={(e) => setSponsorDetails(prev => ({ ...prev, industry: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                value={sponsorDetails.website}
                onChange={(e) => setSponsorDetails(prev => ({ ...prev, website: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactPhone">Contact Phone</Label>
              <Input
                id="contactPhone"
                value={sponsorDetails.contactPhone}
                onChange={(e) => setSponsorDetails(prev => ({ ...prev, contactPhone: e.target.value }))}
              />
            </div>
            {sponsorUpdateError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{sponsorUpdateError}</AlertDescription>
              </Alert>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSponsorEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateSponsorDetails} disabled={isUpdatingSponsor}>
              {isUpdatingSponsor ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
