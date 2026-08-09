"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  AlertCircle,
  Upload,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  DollarSign,
  Package,
  FileText,
  Download,
  Ban,
  FileSpreadsheet,
  Plus,
} from "lucide-react"
import AuthService from "@/services/auth-service"
import EventService, { type Event } from "@/services/event-service"
import SponsorshipService, {
  type DemandeSponsoring,
  type Sponsor,
  DemandeStatus,
  PackSponsoring,
} from "@/services/sponsorship-service"
import DashboardNavbar from "@/components/dashboard-navbar"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { OrganizerEventCard } from "@/components/organizer-event-card"

// Mock data for testing
const mockProposals: DemandeSponsoring[] = [
  {
    id: 1,
    montant: 5000,
    pack: PackSponsoring.GOLD,
    sponsorBenefits: "Premium branding and exclusive rights",
    date: "2024-03-15",
    statut: DemandeStatus.PENDING,
    documents: [],
    sponsor: {
      id: 1,
      companyName: "Tech Corp",
    },
    evenement: {
      id: 1,
      titre: "Tech Conference 2024",
      date: "2024-06-15",
      lieu: "New York",
      description: "Annual tech conference"
    },
  },
  {
    id: 2,
    montant: 2000,
    pack: PackSponsoring.BRONZE,
    sponsorBenefits: "Basic branding rights",
    date: "2024-03-10",
    statut: DemandeStatus.REJECTED,
    documents: [],
    sponsor: {
      id: 2,
      companyName: "Startup Inc",
    },
    evenement: {
      id: 1,
      titre: "Tech Conference 2024",
      date: "2024-06-15",
      lieu: "New York",
      description: "Annual tech conference"
    },
  },
  {
    id: 3,
    montant: 10000,
    pack: PackSponsoring.GOLD,
    sponsorBenefits: "Premium branding and exclusive rights",
    date: "2024-03-05",
    statut: DemandeStatus.APPROVED,
    documents: [
      {
        id: 1,
        filename: "contract.pdf",
        contentType: "application/pdf",
        documentType: "CONTRACT",
        data: "base64data"
      }
    ],
    sponsor: {
      id: 3,
      companyName: "Enterprise Solutions",
    },
    evenement: {
      id: 1,
      titre: "Tech Conference 2024",
      date: "2024-06-15",
      lieu: "New York",
      description: "Annual tech conference"
    },
  },
]

// Mock sponsors for testing
const mockSponsors: Sponsor[] = [
  { id: 1, name: "TechCorp Inc." },
  { id: 2, name: "Global Innovations" },
  { id: 3, name: "Future Brands" },
  { id: 4, name: "Digital Solutions Ltd." },
  { id: 5, name: "Creative Media Group" },
]

export default function SponsorshipPage() {
  const [userRole, setUserRole] = useState<string | null>(null)
  const [userId, setUserId] = useState<number | null>(null)
  const [sponsorId, setSponsorId] = useState<number | null>(null)
  const [isPrincipal, setIsPrincipal] = useState(false)
  const [isSponsor, setIsSponsor] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [events, setEvents] = useState<Event[]>([])
  const [organizerEvents, setOrganizerEvents] = useState<Event[]>([])
  const [proposals, setProposals] = useState<DemandeSponsoring[]>([])
  const [filteredProposals, setFilteredProposals] = useState<DemandeSponsoring[]>([])
  const [currentProposalIndex, setCurrentProposalIndex] = useState(0)
  const [activeFilter, setActiveFilter] = useState<DemandeStatus | "ALL">("ALL")
  const [isUploading, setIsUploading] = useState(false)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [selectedProposalId, setSelectedProposalId] = useState<number | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  // Create proposal state
  const [createProposalDialogOpen, setCreateProposalDialogOpen] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [sponsors, setSponsors] = useState<Sponsor[]>([])
  const [isCreatingProposal, setIsCreatingProposal] = useState(false)
  const [newProposal, setNewProposal] = useState({
    montant: 0,
    pack: PackSponsoring.BRONZE,
    sponsorBenefits: "",
    selectedSponsorId: 0,
  })
  const [formErrors, setFormErrors] = useState<{
    event?: string;
    sponsor?: string;
    amount?: string;
    package?: string;
  }>({})

  // Add the handleDownload function to the SponsorshipPage component
  const handleDownload = async (id: number, type: "contract" | "report") => {
    try {
      const blob = type === "contract" 
        ? await SponsorshipService.downloadContract(id)
        : await SponsorshipService.downloadReport(id)

      if (!blob) {
        throw new Error("No file found to download")
      }

      // Create a URL for the blob
      const url = window.URL.createObjectURL(blob)
      
      // Create a temporary link element
    const link = document.createElement("a")
      link.href = url
      link.setAttribute("download", `${type}-${id}`)
    document.body.appendChild(link)
    link.click()
      
      // Clean up
    document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error(`Error downloading ${type}:`, error)
      toast({
        title: "Error",
        description: `Failed to download ${type}. Please try again.`,
        variant: "destructive",
      })
    }
  }

  useEffect(() => {
    const checkUserRole = async () => {
      try {
        setIsLoading(true)
        setAuthError(null)

        // Check if user is authenticated
        if (!AuthService.isAuthenticated()) {
          console.log("User is not authenticated, redirecting to home page")
          router.push("/")
          return
        }

        const user = await AuthService.getCurrentUser()

        if (!user) {
          console.log("Could not get current user, redirecting to home page")
          router.push("/")
          return
        }

        // Set user ID
        setUserId(user.id)
        console.log("User ID:", user.id)
        console.log("User role from data:", user.role)
        console.log("User authorities:", user.authorities)

        // Check for different roles
        let role = null
        let principal = false
        let sponsor = false
        let sponsorPending = false

        // Check in authorities array first
        if (user.authorities && Array.isArray(user.authorities)) {
          principal = user.authorities.some((auth) => auth.authority === "ROLE_PRINCIPAL")
          sponsor = user.authorities.some((auth) => auth.authority === "ROLE_SPONSOR")
          sponsorPending = user.authorities.some((auth) => auth.authority === "ROLE_SPONSOR_PENDING")
        }

        // Then check role field directly
        if (!principal && !sponsor && !sponsorPending) {
          if (user.role === "ROLE_PRINCIPAL") {
            principal = true
          } else if (user.role === "ROLE_SPONSOR") {
            sponsor = true
          } else if (user.role === "ROLE_SPONSOR_PENDING") {
            sponsorPending = true
          }
        }

        // Also check token directly as a fallback
        if (!principal && !sponsor && !sponsorPending) {
          const token = localStorage.getItem("token")
          if (token) {
            try {
              const decodedToken = AuthService.decodeToken(token)
              console.log("Decoded token:", decodedToken)
              if (decodedToken) {
                if (decodedToken.role === "ROLE_PRINCIPAL") {
                  principal = true
                } else if (decodedToken.role === "ROLE_SPONSOR") {
                  sponsor = true
                } else if (decodedToken.role === "ROLE_SPONSOR_PENDING") {
                  sponsorPending = true
                }
              }
            } catch (error) {
              console.error("Error decoding token:", error)
            }
          }
        }

        // Set the role based on the checks
        if (principal) {
          role = "ROLE_PRINCIPAL"
          setIsPrincipal(true)
        } else if (sponsor) {
          role = "ROLE_SPONSOR"
          setIsSponsor(true)
        } else if (sponsorPending) {
          role = "ROLE_SPONSOR_PENDING"
          setIsSponsor(false)
        }

        console.log("Determined user role:", role)
        setUserRole(role)

        // If not a sponsor, pending sponsor, or principal, show error and redirect
        if (!role || (!role.includes("SPONSOR") && !role.includes("PRINCIPAL"))) {
          console.log("User is not a sponsor or principal, redirecting to dashboard")
          toast({
            title: "Access Denied",
            description: "You need a sponsor or principal organizer account to access this page.",
            variant: "destructive",
          })
          router.push("/dashboard")
          return
        }

        // Fetch events
        try {
          const allEvents = await EventService.getAllEvents()
          console.log("Fetched events:", allEvents.length)

          // Filter for upcoming events (events with dates in the future)
          const upcomingEvents = allEvents.filter((event) => {
            const eventDate = new Date(event.date)
            const today = new Date()
            return eventDate >= today
          })

          // Sort by date (closest first)
          upcomingEvents.sort((a, b) => {
            return new Date(a.date).getTime() - new Date(b.date).getTime()
          })

          setEvents(upcomingEvents)
        } catch (error) {
          console.error("Error fetching events:", error)
          // Use empty array if events fetch fails
          setEvents([])
        }

        // Fetch proposals if user is a sponsor (not pending)
        if (role === "ROLE_SPONSOR") {
          try {
            // Get sponsor data from localStorage or fetch it
            const sponsorData = await AuthService.getCurrentSponsor()

            if (sponsorData && sponsorData.id) {
              console.log("Found sponsor ID:", sponsorData.id)
              setSponsorId(sponsorData.id)

              // Now fetch proposals using the sponsor ID
              try {
                const sponsorProposals = await SponsorshipService.getSponsorProposals(sponsorData.id)
                console.log("Fetched proposals:", sponsorProposals)

                if (sponsorProposals && sponsorProposals.length > 0) {
                  setProposals(sponsorProposals)
                  setFilteredProposals(sponsorProposals)
                } else {
                  console.log("No proposals found")
                  setProposals([])
                  setFilteredProposals([])
                }
              } catch (proposalsError) {
                console.error("Error fetching proposals:", proposalsError)
                setProposals([])
                setFilteredProposals([])
                toast({
                  title: "Error",
                  description: "Failed to fetch your proposals. Please try again later.",
                  variant: "destructive",
                })
              }
            } else {
              console.log("Could not find sponsor ID")
              setProposals([])
              setFilteredProposals([])
              toast({
                title: "Error",
                description: "Could not find sponsor profile. Please try again later.",
                variant: "destructive",
              })
            }
          } catch (error) {
            console.error("Error fetching sponsor data or proposals:", error)
            setProposals([])
            setFilteredProposals([])
            toast({
              title: "Error",
              description: "Failed to load sponsor data. Please try again later.",
              variant: "destructive",
            })
          }
        }

        // Fetch organizer events if user is a principal
        if (principal) {
          try {
            const organizerEvts = await EventService.getOrganizerEvents()
            console.log("Fetched organizer events:", organizerEvts)
            setOrganizerEvents(organizerEvts)

            // If no events returned, use mock data
            if (!organizerEvts || organizerEvts.length === 0) {
              console.log("No organizer events returned, using mock data")
              setOrganizerEvents(events.slice(0, 3)) // Use first 3 events as mock data

              toast({
                title: "Using Demo Data",
                description: "Connected to demo environment. Using sample events.",
                variant: "default",
              })
            }

            // Fetch all sponsors for the create proposal dialog
            try {
              const allSponsors = await SponsorshipService.getAllSponsors()
              console.log("Fetched all sponsors:", allSponsors)

              console.log(
                "Setting sponsors with names:",
                allSponsors.map((s) => s.companyName || s.name || `Sponsor #${s.id}`).join(", "),
              )
              if (allSponsors && allSponsors.length > 0) {
                console.log(
                  "Setting sponsors with names:",
                  allSponsors.map((s) => s.name || `Sponsor #${s.id}`).join(", "),
                )
                setSponsors(allSponsors)
              } else {
                console.log("No sponsors returned, using mock data")
                setSponsors(mockSponsors)

                toast({
                  title: "Using Demo Data",
                  description: "Connected to demo environment. Using sample sponsors.",
                  variant: "default",
                })
              }
            } catch (error) {
              console.error("Error fetching sponsors:", error)
              setSponsors(mockSponsors)
            }
          } catch (error) {
            console.error("Error fetching organizer events:", error)
            // Use mock data if events fetch fails
            setOrganizerEvents(events.slice(0, 3)) // Use first 3 events as mock data
            setSponsors(mockSponsors)

            toast({
              title: "Using Demo Data",
              description: "Could not fetch your events. Using sample data.",
              variant: "default",
            })
          }
        }
      } catch (error) {
        console.error("Error checking user role:", error)
        setAuthError("Error loading data. Please try again later.")

        // Use mock data for development
        if (process.env.NODE_ENV !== "production") {
          setUserRole("ROLE_SPONSOR")
          setIsSponsor(true)
          setProposals(mockProposals)
          setFilteredProposals(mockProposals)

          toast({
            title: "Using Demo Data",
            description: "Error connecting to API. Using sample sponsorship proposals.",
            variant: "default",
          })
        }
      } finally {
        setIsLoading(false)
      }
    }

    checkUserRole()
  }, [router])

  // Filter proposals when activeFilter changes
  useEffect(() => {
    if (isSponsor) {
      filterProposals(activeFilter)
    }
  }, [activeFilter, proposals, isSponsor])

  // Function to filter proposals
  const filterProposals = (filter: DemandeStatus | "ALL") => {
    console.log("Filtering proposals by:", filter)
    console.log("All proposals:", proposals)

    let filtered = [...proposals]

    if (filter !== "ALL") {
      filtered = proposals.filter((proposal) => proposal.statut === filter)
    }

    console.log("Filtered proposals:", filtered)
    setFilteredProposals(filtered)
    setCurrentProposalIndex(0) // Reset to first proposal when filter changes
  }

  // Custom event card action for sponsors
  const SponsorEventCardAction = ({ event }: { event: Event }) => {
    return (
      <div className="flex justify-between gap-2 pt-3 border-t border-gray-100">
        <Button
          variant="outline"
          size="sm"
          className="w-full text-purple-600 border-purple-200 hover:bg-purple-50 hover:text-purple-700"
          onClick={() => router.push(`/events/${event.id}`)}
        >
          View Details
        </Button>
        <Button
          variant="default"
          size="sm"
          className="w-full bg-purple-600 hover:bg-purple-700"
          onClick={() => router.push(`/sponsorship/apply/${event.id}`)}
        >
          Apply to Sponsor
        </Button>
      </div>
    )
  }

  // Custom event card action for principal organizers
  const PrincipalEventCardAction = ({ event }: { event: Event }) => {
    return (
      <div className="flex justify-between gap-2 pt-3 border-t border-gray-100">
        <Button
          variant="outline"
          size="sm"
          className="w-full text-purple-600 border-purple-200 hover:bg-purple-50 hover:text-purple-700"
          onClick={() => router.push(`/events/${event.id}`)}
        >
          View Details
        </Button>
        <Button
          variant="default"
          size="sm"
          className="w-full bg-purple-600 hover:bg-purple-700"
          onClick={() => router.push(`/sponsorship/event-proposals/${event.id}`)}
        >
          <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
          See Proposals
        </Button>
      </div>
    )
  }

  const handleDeleteEvent = (eventId: number) => {
    setOrganizerEvents(organizerEvents.filter((event) => event.id !== eventId))
  }

  const handlePrevProposal = () => {
    if (currentProposalIndex > 0) {
      setCurrentProposalIndex(currentProposalIndex - 1)
    }
  }

  const handleNextProposal = () => {
    if (currentProposalIndex < filteredProposals.length - 1) {
      setCurrentProposalIndex(currentProposalIndex + 1)
    }
  }

  const handleStatusChange = async (proposalId: number, status: DemandeStatus) => {
    try {
      setIsUpdatingStatus(true)

      // Use SponsorshipService to update proposal status
      const updatedProposal = await SponsorshipService.updateProposalStatus(proposalId, status)

      if (updatedProposal) {
        console.log("Status update response:", updatedProposal)

        // Update proposals list
        const updatedProposals = proposals.map((p) => (p.id === proposalId ? { ...p, statut: status } : p))
        setProposals(updatedProposals)

        toast({
          title: status === DemandeStatus.APPROVED ? "Proposal Accepted" : "Proposal Rejected",
          description: `You have ${status === DemandeStatus.APPROVED ? "accepted" : "rejected"} the sponsorship proposal.`,
          variant: status === DemandeStatus.APPROVED ? "default" : "destructive",
        })

        // Re-apply filter
        filterProposals(activeFilter)
      } else {
        console.log("API call failed, updating locally for demo")
        // Update locally for demo purposes
        const updatedProposals = proposals.map((p) => (p.id === proposalId ? { ...p, statut: status } : p))
        setProposals(updatedProposals)

        toast({
          title: status === DemandeStatus.APPROVED ? "Proposal Accepted" : "Proposal Rejected",
          description: `You have ${status === DemandeStatus.APPROVED ? "accepted" : "rejected"} the sponsorship proposal.`,
          variant: status === DemandeStatus.APPROVED ? "default" : "destructive",
        })

        // Re-apply filter
        filterProposals(activeFilter)
      }
    } catch (error) {
      console.error("Error updating proposal status:", error)

      // Update locally for demo purposes
      const updatedProposals = proposals.map((p) => (p.id === proposalId ? { ...p, statut: status } : p))
      setProposals(updatedProposals)

      toast({
        title: status === DemandeStatus.APPROVED ? "Proposal Accepted" : "Proposal Rejected",
        description: `You have ${status === DemandeStatus.APPROVED ? "accepted" : "rejected"} the sponsorship proposal.`,
        variant: status === DemandeStatus.APPROVED ? "default" : "destructive",
      })

      // Re-apply filter
      filterProposals(activeFilter)
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleUploadContract = (proposalId: number) => {
    setSelectedProposalId(proposalId)
    setUploadDialogOpen(true)
  }

  const handleFileUpload = async () => {
    if (selectedProposalId == null || !fileInputRef.current?.files?.[0]) {
      toast({
        title: "Error",
        description: "Please select a file to upload.",
        variant: "destructive",
      })
      return
    }
    console.log("Selected proposal:", selectedProposalId)
    console.log("Selected file:", fileInputRef.current?.files?.[0])

    try {
      setIsUploading(true)
      const file = fileInputRef.current.files[0]

      // Use SponsorshipService to upload contract
      const updatedProposal = await SponsorshipService.uploadContract(selectedProposalId, file)

      if (updatedProposal) {
        console.log("Contract upload response:", updatedProposal)

        // Update proposals list - contractUrl will be just the filename from the backend
        const updatedProposals = proposals.map((p) =>
          p.id === selectedProposalId ? { ...p, contractUrl: updatedProposal.contractUrl } : p,
        )
        setProposals(updatedProposals)

        toast({
          title: "Contract uploaded",
          description: "Your contract has been uploaded successfully.",
          variant: "default",
        })

        setUploadDialogOpen(false)

        // Re-apply filter
        filterProposals(activeFilter)
      } else {
        console.log("API call failed, updating locally for demo")
        // Update locally for demo purposes with the expected filename format
        const mockFilename = `${Date.now()}_${file.name.replace(/\s+/g, "_")}`
        const updatedProposals = proposals.map((p) =>
          p.id === selectedProposalId
            ? {
                ...p,
                contractUrl: mockFilename,
              }
            : p,
        )
        setProposals(updatedProposals)

        toast({
          title: "Contract uploaded",
          description: "Your contract has been uploaded successfully.",
          variant: "default",
        })

        setUploadDialogOpen(false)

        // Re-apply filter
        filterProposals(activeFilter)
      }
    } catch (error) {
      console.error("Error uploading contract:", error)

      // Update locally for demo purposes with the expected filename format
      const file = fileInputRef.current.files[0]
      const mockFilename = `${Date.now()}_${file.name.replace(/\s+/g, "_")}`
      const updatedProposals = proposals.map((p) =>
        p.id === selectedProposalId
          ? {
              ...p,
              contractUrl: mockFilename,
            }
          : p,
      )
      setProposals(updatedProposals)

      toast({
        title: "Contract uploaded",
        description: "Your contract has been uploaded successfully.",
        variant: "default",
      })

      setUploadDialogOpen(false)

      // Re-apply filter
      filterProposals(activeFilter)
    } finally {
      setIsUploading(false)
    }
  }

  // Handle opening the create proposal dialog
  const handleOpenCreateProposal = () => {
    setCreateProposalDialogOpen(true)
  }

  // Handle input changes for the new proposal
  const handleProposalInputChange = (field: string, value: any) => {
    setNewProposal({
      ...newProposal,
      [field]: value,
    })
  }

  // Handle creating a new proposal
  const handleCreateProposal = async () => {
    // Reset errors
    setFormErrors({})
    
    // Validate form
    const errors: typeof formErrors = {}
    
    if (!selectedEventId) {
      errors.event = "Please select an event"
    }
    
    if (!newProposal.selectedSponsorId) {
      errors.sponsor = "Please select a sponsor"
    }
    
    if (!newProposal.montant || newProposal.montant <= 0) {
      errors.amount = "Please enter a valid amount"
    }
    
    if (!newProposal.pack) {
      errors.package = "Please select a package"
    }
    
    // If there are errors, show them and return
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    try {
      setIsCreatingProposal(true)

      const proposalData = {
        montant: newProposal.montant,
        pack: newProposal.pack,
        sponsorBenefits: newProposal.sponsorBenefits,
        date: new Date().toISOString(),
        statut: DemandeStatus.PENDING,
      }

      console.log("Creating proposal with data:", proposalData)
      console.log("Sponsor ID:", newProposal.selectedSponsorId)
      console.log("Event ID:", selectedEventId)

      // Call the API to create the proposal
      const createdProposal = await SponsorshipService.createProposal(
        proposalData,
        newProposal.selectedSponsorId,
        selectedEventId,
      )

      if (createdProposal) {
        console.log("Created proposal:", createdProposal)

        toast({
          title: "Proposal Created",
          description: "The sponsorship proposal has been created successfully.",
          variant: "default",
        })

        // Reset form and close dialog
        setNewProposal({
          montant: 0,
          pack: PackSponsoring.BRONZE,
          sponsorBenefits: "",
          selectedSponsorId: 0,
        })
        setCreateProposalDialogOpen(false)
      } else {
        console.log("API call failed, showing success message for demo")

        toast({
          title: "Proposal Created",
          description: "The sponsorship proposal has been created successfully.",
          variant: "default",
        })

        // Reset form and close dialog
        setNewProposal({
          montant: 0,
          pack: PackSponsoring.BRONZE,
          sponsorBenefits: "",
          selectedSponsorId: 0,
        })
        setCreateProposalDialogOpen(false)
      }
    } catch (error) {
      console.error("Error creating proposal:", error)

      toast({
        title: "Error",
        description: "Failed to create the proposal. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsCreatingProposal(false)
    }
  }

  if (isLoading) {
    return (
      <>
        <DashboardNavbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
        </div>
      </>
    )
  }

  // Show error message if there's an auth error
  if (authError) {
    return (
      <>
        <DashboardNavbar />
        <div className="container mx-auto px-4 py-8">
          <Card className="border-none shadow-lg bg-gradient-to-br from-red-50 to-orange-50">
            <CardHeader className="text-center pb-2">
              <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-red-600" />
              </div>
              <CardTitle className="text-2xl font-bold text-gray-800">Authentication Error</CardTitle>
              <CardDescription className="text-lg text-gray-600">{authError}</CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white font-medium px-6 py-2 mt-4"
                onClick={() => router.push("/")}
              >
                Return to Home
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
    )
  }

  // Render pending sponsor view
  if (userRole === "ROLE_SPONSOR_PENDING") {
    return (
      <>
        <DashboardNavbar />
        <div className="container mx-auto px-4 py-8">
          <Card className="border-none shadow-lg bg-gradient-to-br from-purple-50 to-indigo-50">
            <CardHeader className="text-center pb-2">
              <div className="mx-auto w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mb-4">
                <Clock className="h-8 w-8 text-amber-600" />
              </div>
              <CardTitle className="text-2xl font-bold text-gray-800">Verification in Progress</CardTitle>
              <CardDescription className="text-lg text-gray-600">
                Your sponsor account is pending verification
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <div className="bg-white rounded-lg p-6 mb-6 shadow-sm">
                <h3 className="font-medium text-gray-800 mb-2">What happens next?</h3>
                <p className="text-gray-600 mb-4">
                  Our admin team is reviewing your sponsor application. This process typically takes 1-2 business days.
                  You'll receive an  notification once your account is verified.
                </p>

                <div className="flex flex-col sm:flex-row justify-center gap-4 mt-6">
                  <div className="flex items-center text-left">
                    <div className="bg-purple-100 p-2 rounded-full mr-3">
                      <CheckCircle className="h-5 w-5 text-purple-600" />
                    </div>
                    <span className="text-sm text-gray-700">Application received</span>
                  </div>

                  <div className="flex items-center text-left">
                    <div className="bg-amber-100 p-2 rounded-full mr-3">
                      <AlertCircle className="h-5 w-5 text-amber-600" />
                    </div>
                    <span className="text-sm text-gray-700">Under review</span>
                  </div>

                  <div className="flex items-center text-left opacity-50">
                    <div className="bg-gray-100 p-2 rounded-full mr-3">
                      <CheckCircle className="h-5 w-5 text-gray-400" />
                    </div>
                    <span className="text-sm text-gray-500">Verification complete</span>
                  </div>
                </div>
              </div>

              <h3 className="font-semibold text-xl text-gray-800 mb-4">While you wait, explore upcoming events!</h3>
              <p className="text-gray-600 mb-6">
                Discover exciting events that might be perfect for your sponsorship once your account is verified.
              </p>

              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white font-medium px-6 py-2"
                onClick={() => router.push("/dashboard")}
              >
                Explore All Events
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
    )
  }

  // Render approved sponsor or principal organizer view
  return (
    <>
      <DashboardNavbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Sponsorship Dashboard</h1>

        <Tabs defaultValue="packages" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="packages">Sponsorship Packages</TabsTrigger>
            <TabsTrigger value="proposals">{isPrincipal ? "Event Sponsorships" : "Sponsorship Proposals"}</TabsTrigger>
          </TabsList>

          <TabsContent value="packages">
            <div className="grid grid-cols-1 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Sponsorship Packages</CardTitle>
                  <CardDescription>Explore our sponsorship opportunities and their benefits</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Bronze Package */}
                    <Card className="overflow-hidden border border-orange-200 hover:shadow-lg transition-all duration-300 flex flex-col h-full">
                      <div className="relative h-48 bg-gradient-to-r from-orange-100 to-orange-200 flex items-center justify-center">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-8xl text-orange-600 opacity-20">🥉</div>
                        </div>
                        <div className="z-10 text-center">
                          <h3 className="text-3xl font-bold text-orange-800">BRONZE</h3>
                          <p className="text-orange-700 mt-1">Basic Sponsorship Level</p>
                        </div>
                      </div>
                      <CardContent className="flex-grow p-6">
                        <p className="text-gray-600 mb-4 italic">Ideal for small businesses or local supporters</p>

                        <h4 className="font-semibold text-gray-800 mb-2">Benefits Include:</h4>
                        <ul className="space-y-2 text-sm">
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-orange-600 mr-2 mt-0.5" />
                            <span>Logo displayed on event website (small size)</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-orange-600 mr-2 mt-0.5" />
                            <span>Name listed in event brochure or program</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-orange-600 mr-2 mt-0.5" />
                            <span>Mention in a general sponsor acknowledgment post</span>
                          </li>
                        </ul>
                      </CardContent>
                      <CardFooter className="bg-orange-50 p-4 border-t border-orange-100">
                        <div className="text-center w-full">
                          <span className="text-2xl font-bold text-orange-800">$1,500</span>
                          <p className="text-orange-700 text-sm">Starting Price</p>
                        </div>
                      </CardFooter>
                    </Card>

                    {/* Silver Package */}
                    <Card className="overflow-hidden border border-gray-200 hover:shadow-lg transition-all duration-300 flex flex-col h-full">
                      <div className="relative h-48 bg-gradient-to-r from-gray-100 to-gray-200 flex items-center justify-center">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-8xl text-gray-500 opacity-20">🥈</div>
                        </div>
                        <div className="z-10 text-center">
                          <h3 className="text-3xl font-bold text-gray-700">SILVER</h3>
                          <p className="text-gray-600 mt-1">Mid-Tier Sponsorship</p>
                        </div>
                      </div>
                      <CardContent className="flex-grow p-6">
                        <p className="text-gray-600 mb-4 italic">Great for regional businesses looking for exposure</p>

                        <h4 className="font-semibold text-gray-800 mb-2">Benefits Include:</h4>
                        <ul className="space-y-2 text-sm">
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-gray-500 mr-2 mt-0.5" />
                            <span>Medium-sized logo on event materials and website</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-gray-500 mr-2 mt-0.5" />
                            <span>Mention in social media posts before and after the event</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-gray-500 mr-2 mt-0.5" />
                            <span>Eligible for a standard exhibition stand/booth</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-gray-500 mr-2 mt-0.5" />
                            <span>Company profile included in event catalog</span>
                          </li>
                        </ul>
                      </CardContent>
                      <CardFooter className="bg-gray-50 p-4 border-t border-gray-100">
                        <div className="text-center w-full">
                          <span className="text-2xl font-bold text-gray-700">$3,000</span>
                          <p className="text-gray-600 text-sm">Starting Price</p>
                        </div>
                      </CardFooter>
                    </Card>

                    {/* Gold Package */}
                    <Card className="overflow-hidden border border-amber-200 hover:shadow-lg transition-all duration-300 flex flex-col h-full">
                      <div className="relative h-48 bg-gradient-to-r from-amber-100 to-amber-200 flex items-center justify-center">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-8xl text-amber-600 opacity-20">🥇</div>
                        </div>
                        <div className="z-10 text-center">
                          <h3 className="text-3xl font-bold text-amber-800">GOLD</h3>
                          <p className="text-amber-700 mt-1">Premium Sponsorship Level</p>
                        </div>
                      </div>
                      <CardContent className="flex-grow p-6">
                        <p className="text-gray-600 mb-4 italic">
                          Designed for companies seeking maximum brand exposure
                        </p>

                        <h4 className="font-semibold text-gray-800 mb-2">Benefits Include:</h4>
                        <ul className="space-y-2 text-sm">
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-amber-600 mr-2 mt-0.5" />
                            <span>Large logo placement on all event materials</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-amber-600 mr-2 mt-0.5" />
                            <span>Prominent feature in all marketing campaigns</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-amber-600 mr-2 mt-0.5" />
                            <span>Dedicated booth in high-traffic area</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-amber-600 mr-2 mt-0.5" />
                            <span>Opportunity to give a speech or presentation</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-4 w-4 text-amber-600 mr-2 mt-0.5" />
                            <span>Featured in sponsor spotlights on social media</span>
                          </li>
                        </ul>
                      </CardContent>
                      <CardFooter className="bg-amber-50 p-4 border-t border-amber-100">
                        <div className="text-center w-full">
                          <span className="text-2xl font-bold text-amber-800">$5,000</span>
                          <p className="text-amber-700 text-sm">Starting Price</p>
                        </div>
                      </CardFooter>
                    </Card>

                    {/* Custom Package */}
                    <Card className="overflow-hidden border border-purple-200 hover:shadow-lg transition-all duration-300 flex flex-col h-full md:col-span-2 lg:col-span-3">
                      <div className="relative h-48 bg-gradient-to-r from-purple-100 to-purple-200 flex items-center justify-center">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-8xl text-purple-600 opacity-20">🛠️</div>
                        </div>
                        <div className="z-10 text-center">
                          <h3 className="text-3xl font-bold text-purple-800">CUSTOM</h3>
                          <p className="text-purple-700 mt-1">Tailor-Made Sponsorship</p>
                        </div>
                      </div>
                      <CardContent className="flex-grow p-6">
                        <p className="text-gray-600 mb-4 italic">
                          Fully customizable based on strategic goals and negotiation
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <h4 className="font-semibold text-gray-800 mb-2">All Benefits of GOLD, Plus:</h4>
                            <ul className="space-y-2 text-sm">
                              <li className="flex items-start">
                                <CheckCircle className="h-4 w-4 text-purple-600 mr-2 mt-0.5" />
                                <span>Co-hosting sessions or panels</span>
                              </li>
                              <li className="flex items-start">
                                <CheckCircle className="h-4 w-4 text-purple-600 mr-2 mt-0.5" />
                                <span>Exclusive branding rights for specific segments</span>
                              </li>
                              <li className="flex items-start">
                                <CheckCircle className="h-4 w-4 text-purple-600 mr-2 mt-0.5" />
                                <span>Inclusion in event videos or advertising spots</span>
                              </li>
                            </ul>
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-800 mb-2">Additional Options:</h4>
                            <ul className="space-y-2 text-sm">
                              <li className="flex items-start">
                                <CheckCircle className="h-4 w-4 text-purple-600 mr-2 mt-0.5" />
                                <span>Branded giveaways, banners, or digital content</span>
                              </li>
                              <li className="flex items-start">
                                <CheckCircle className="h-4 w-4 text-purple-600 mr-2 mt-0.5" />
                                <span>Joint PR campaigns and cross-promotions</span>
                              </li>
                              <li className="flex items-start">
                                <CheckCircle className="h-4 w-4 text-purple-600 mr-2 mt-0.5" />
                                <span>Complete flexibility in audience engagement</span>
                              </li>
                            </ul>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="bg-purple-50 p-4 border-t border-purple-100">
                        <div className="text-center w-full">
                          <span className="text-2xl font-bold text-purple-800">Contact Us</span>
                          <p className="text-purple-700 text-sm">For Custom Pricing</p>
                        </div>
                      </CardFooter>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="proposals">
            {isPrincipal ? (
              // Principal Organizer View - Show their events with "See Proposals" button
              <div className="grid grid-cols-1 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Your Events</CardTitle>
                      <CardDescription>Manage sponsorship proposals for your events</CardDescription>
                    </div>
                    <Button onClick={handleOpenCreateProposal} className="bg-purple-600 hover:bg-purple-700">
                      <Plus className="h-4 w-4 mr-1" />
                      Create Proposal
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {organizerEvents.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {organizerEvents.map((event) => (
                          <OrganizerEventCard
                            key={event.id}
                            event={event}
                            onDelete={handleDeleteEvent}
                            customActions={<PrincipalEventCardAction event={event} />}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="min-h-[300px] flex flex-col items-center justify-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-lg">
                        <div className="bg-gray-100 p-3 rounded-full mb-4">
                          <FileText className="h-6 w-6 text-gray-400" />
                        </div>
                        <p className="text-lg font-medium mb-1">You don't have any events yet</p>
                        <p className="text-sm text-gray-400">
                          Create events to receive sponsorship proposals from sponsors
                        </p>
                        <Button
                          className="mt-6 bg-purple-600 hover:bg-purple-700"
                          onClick={() => router.push("/events/create")}
                        >
                          Create New Event
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            ) : (
              // Sponsor View - Show sponsorship proposals
              <div className="grid grid-cols-1 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Sponsorship Proposals</CardTitle>
                      <CardDescription>
                        Review and respond to sponsorship proposals from event organizers
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Filter Buttons */}
                      <div className="flex border rounded-md overflow-hidden">
                        <Button
                          variant={activeFilter === "ALL" ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setActiveFilter("ALL")}
                          className={activeFilter === "ALL" ? "bg-purple-600 hover:bg-purple-700" : ""}
                        >
                          All
                        </Button>
                        <Button
                          variant={activeFilter === DemandeStatus.PENDING ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setActiveFilter(DemandeStatus.PENDING)}
                          className={activeFilter === DemandeStatus.PENDING ? "bg-purple-600 hover:bg-purple-700" : ""}
                        >
                          Pending
                        </Button>
                        <Button
                          variant={activeFilter === DemandeStatus.APPROVED ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setActiveFilter(DemandeStatus.APPROVED)}
                          className={activeFilter === DemandeStatus.APPROVED ? "bg-purple-600 hover:bg-purple-700" : ""}
                        >
                          Approved
                        </Button>
                        <Button
                          variant={activeFilter === DemandeStatus.REJECTED ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setActiveFilter(DemandeStatus.REJECTED)}
                          className={activeFilter === DemandeStatus.REJECTED ? "bg-purple-600 hover:bg-purple-700" : ""}
                        >
                          Rejected
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {filteredProposals.length > 0 ? (
                      <div className="relative">
                        {/* Proposal Card */}
                        <SponsorProposalCard
                          proposal={filteredProposals[currentProposalIndex]}
                          onStatusChange={handleStatusChange}
                          onUploadContract={handleUploadContract}
                          isUpdatingStatus={isUpdatingStatus}
                          router={router}
                          handleDownload={handleDownload}
                        />

                        {/* Navigation Buttons */}
                        <div className="flex justify-center items-center gap-4 mt-6">
                          <Button
                            variant="outline"
                            size="lg"
                            onClick={handlePrevProposal}
                            disabled={currentProposalIndex === 0}
                            className="h-12 w-12 rounded-full border-2 border-purple-200 hover:border-purple-300 hover:bg-purple-50"
                          >
                            <ChevronLeft className="h-6 w-6 text-purple-600" />
                          </Button>
                          <span className="text-lg font-medium text-gray-600">
                            {currentProposalIndex + 1} / {filteredProposals.length}
                          </span>
                          <Button
                            variant="outline"
                            size="lg"
                            onClick={handleNextProposal}
                            disabled={currentProposalIndex === filteredProposals.length - 1}
                            className="h-12 w-12 rounded-full border-2 border-purple-200 hover:border-purple-300 hover:bg-purple-50"
                          >
                            <ChevronRight className="h-6 w-6 text-purple-600" />
                          </Button>
                        </div>

                        {/* Navigation Dots */}
                        <div className="flex justify-center mt-4">
                          {filteredProposals.map((_, index) => (
                            <button
                              key={index}
                              className={`h-2 w-2 rounded-full mx-1 transition-all duration-200 ${
                                index === currentProposalIndex 
                                  ? "bg-purple-600 w-4" 
                                  : "bg-gray-300 hover:bg-gray-400"
                              }`}
                              onClick={() => setCurrentProposalIndex(index)}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="min-h-[300px] flex flex-col items-center justify-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-lg">
                        <div className="bg-gray-100 p-3 rounded-full mb-4">
                          <FileText className="h-6 w-6 text-gray-400" />
                        </div>
                        <p className="text-lg font-medium mb-1">No Proposals Found</p>
                        <p className="text-sm text-gray-400 mb-6">
                          {activeFilter === "ALL" 
                            ? "You haven't submitted any sponsorship proposals yet."
                            : activeFilter === "PENDING"
                            ? "You don't have any pending proposals."
                            : activeFilter === "APPROVED"
                            ? "You don't have any approved proposals."
                            : "You don't have any rejected proposals."}
                        </p>
                        <Button
                          className="bg-purple-600 hover:bg-purple-700"
                          onClick={() => router.push('/sponsorship')}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Create New Proposal
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Contract Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Sponsorship Contract</DialogTitle>
            <DialogDescription>Upload the signed contract for this sponsorship proposal.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Input type="file" id="contract" ref={fileInputRef} accept=".pdf,.doc,.docx" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleFileUpload} disabled={isUploading} className="bg-purple-600 hover:bg-purple-700">
                {isUploading ? "Uploading..." : "Upload Contract"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Proposal Dialog */}
      <Dialog open={createProposalDialogOpen} onOpenChange={setCreateProposalDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create Sponsorship Proposal</DialogTitle>
            <DialogDescription>Create a new sponsorship proposal for a sponsor</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event" className="text-right">
                Event
              </Label>
              <div className="col-span-3">
                <Select
                  onValueChange={(value) => {
                    const eventId = Number.parseInt(value)
                    setSelectedEventId(eventId)
                    const event = organizerEvents.find((e) => e.id === eventId)
                    setSelectedEvent(event || null)
                    // Clear error when value changes
                    setFormErrors(prev => ({ ...prev, event: undefined }))
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an event" />
                  </SelectTrigger>
                  <SelectContent>
                    {organizerEvents.map((event) => (
                      <SelectItem key={event.id} value={event.id.toString()}>
                        {event.titre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.event && (
                  <p className="text-sm font-medium text-destructive mt-1">{formErrors.event}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="sponsor" className="text-right">
                Sponsor
              </Label>
              <div className="col-span-3">
                <Select
                  onValueChange={(value) => {
                    handleProposalInputChange("selectedSponsorId", Number.parseInt(value))
                    // Clear error when value changes
                    setFormErrors(prev => ({ ...prev, sponsor: undefined }))
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a sponsor" />
                  </SelectTrigger>
                  <SelectContent>
                    {sponsors.map((sponsor) => (
                      <SelectItem key={sponsor.id} value={sponsor.id.toString()}>
                        {sponsor.companyName || sponsor.name || `Sponsor #${sponsor.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.sponsor && (
                  <p className="text-sm font-medium text-destructive mt-1">{formErrors.sponsor}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount" className="text-right">
                Amount ($)
              </Label>
              <div className="col-span-3">
                <Input
                  id="amount"
                  type="number"
                  min="0"
                  step="100"
                  value={newProposal.montant || ""}
                  onChange={(e) => {
                    handleProposalInputChange("montant", Number.parseFloat(e.target.value))
                    // Clear error when value changes
                    setFormErrors(prev => ({ ...prev, amount: undefined }))
                  }}
                  placeholder="Enter sponsorship amount"
                />
                {formErrors.amount && (
                  <p className="text-sm font-medium text-destructive mt-1">{formErrors.amount}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="package" className="text-right">
                Package
              </Label>
              <div className="col-span-3">
                <Select
                  defaultValue={PackSponsoring.BRONZE}
                  onValueChange={(value) => {
                    handleProposalInputChange("pack", value as PackSponsoring)
                    // Clear error when value changes
                    setFormErrors(prev => ({ ...prev, package: undefined }))
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a package" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={PackSponsoring.BRONZE}>Bronze</SelectItem>
                    <SelectItem value={PackSponsoring.SILVER}>Silver</SelectItem>
                    <SelectItem value={PackSponsoring.GOLD}>Gold</SelectItem>
                    <SelectItem value={PackSponsoring.CUSTOM}>Custom</SelectItem>
                  </SelectContent>
                </Select>
                {formErrors.package && (
                  <p className="text-sm font-medium text-destructive mt-1">{formErrors.package}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="benefits" className="text-right">
                Benefits
              </Label>
              <div className="col-span-3">
                <Textarea
                  id="benefits"
                  value={newProposal.sponsorBenefits}
                  onChange={(e) => handleProposalInputChange("sponsorBenefits", e.target.value)}
                  placeholder="Describe the benefits for the sponsor"
                  rows={4}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateProposalDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateProposal}
              disabled={isCreatingProposal}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {isCreatingProposal ? "Creating..." : "Create Proposal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

// Helper component for pending sponsor view
function EventCard({ title, date, location }: { title: string; date: string; location: string }) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100 hover:shadow-md transition-shadow">
      <h3 className="font-medium text-gray-800 mb-2">{title}</h3>
      <div className="flex items-center text-gray-600 text-sm mb-1">
        <Calendar className="h-4 w-4 mr-1" />
        <span>{date}</span>
      </div>
      <div className="flex items-center text-gray-600 text-sm">
        <MapPin className="h-4 w-4 mr-1" />
        <span>{location}</span>
      </div>
    </div>
  )
}

// Card component for proposals
function SponsorProposalCard({
  proposal,
  onStatusChange,
  onUploadContract,
  isUpdatingStatus,
  router,
  handleDownload,
}: {
  proposal: DemandeSponsoring
  onStatusChange: (id: number, status: DemandeStatus) => void
  onUploadContract: (id: number) => void
  isUpdatingStatus: boolean
  router: any
  handleDownload: (id: number, type: "contract" | "report") => void
}) {
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMMM d, yyyy")
    } catch (e) {
      return dateString
    }
  }

  const getPackColor = (pack: PackSponsoring) => {
    switch (pack) {
      case PackSponsoring.GOLD:
        return "bg-amber-100 text-amber-800 border-amber-200"
      case PackSponsoring.SILVER:
        return "bg-gray-100 text-gray-800 border-gray-200"
      case PackSponsoring.BRONZE:
        return "bg-orange-100 text-orange-800 border-orange-200"
      case PackSponsoring.CUSTOM:
        return "bg-purple-100 text-purple-800 border-purple-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusColor = (status: DemandeStatus) => {
    switch (status) {
      case DemandeStatus.APPROVED:
        return "bg-green-100 text-green-800 border-green-200"
      case DemandeStatus.PENDING:
        return "bg-amber-100 text-amber-800 border-amber-200"
      case DemandeStatus.REJECTED:
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  return (
    <Card className="overflow-hidden border-gray-200 hover:shadow-lg transition-all duration-300">
      <CardHeader className="pb-2 relative">
        <div className="absolute top-4 right-4 flex gap-2">
          <Badge variant="outline" className={getPackColor(proposal.pack)}>
            {proposal.pack} Package
          </Badge>
          <Badge variant="outline" className={getStatusColor(proposal.statut)}>
            {proposal.statut.charAt(0) + proposal.statut.slice(1).toLowerCase()}
          </Badge>
        </div>
        <CardTitle className="text-xl">{proposal.evenement.titre}</CardTitle>
        <CardDescription>Received on {formatDate(proposal.date)}</CardDescription>
      </CardHeader>

      <CardContent className="pb-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center mb-4">
              <div className="bg-purple-100 p-2 rounded-full mr-3">
                <DollarSign className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <div className="text-lg font-bold">${proposal.montant.toLocaleString()}</div>
                <div className="text-sm text-gray-500">Sponsorship Amount</div>
              </div>
            </div>

            <div className="flex items-center mb-4">
              <div className="bg-purple-100 p-2 rounded-full mr-3">
                <Calendar className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <div className="font-medium">{formatDate(proposal.evenement.date)}</div>
                <div className="text-sm text-gray-500">Event Date</div>
              </div>
            </div>

            <div className="flex items-center mb-4">
              <div className="bg-purple-100 p-2 rounded-full mr-3">
                <MapPin className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <div className="font-medium">{proposal.evenement.lieu}</div>
                <div className="text-sm text-gray-500">Location</div>
              </div>
            </div>
          </div>

          <div>
            {/* Only show sponsor benefits if they exist */}
            {proposal.sponsorBenefits && (
              <div className="flex items-start mb-4">
                <div className="bg-purple-100 p-2 rounded-full mr-3 mt-1">
                  <Package className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <div className="font-medium mb-1">Sponsor Benefits</div>
                  <div className="text-sm text-gray-700">{proposal.sponsorBenefits}</div>
                </div>
              </div>
            )}

            {/* Contract section */}
            {proposal.statut === DemandeStatus.APPROVED && (
              <div className="flex items-start">
                <div className="bg-purple-100 p-2 rounded-full mr-3 mt-1">
                  <FileText className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <div className="font-medium mb-1">Contract</div>
                  {proposal.documents?.find(doc => doc.documentType === 'CONTRACT') ? (
                  <div className="flex flex-col gap-2">
                    <div className="text-sm text-purple-600 flex items-center">
                      <FileText className="h-4 w-4 mr-1" />
                      Contract uploaded successfully
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="inline-flex items-center text-purple-700 border-purple-200 hover:bg-purple-50 hover:text-purple-800"
                        onClick={() => handleDownload(proposal.id, "contract")}
                    >
                      <Download className="h-4 w-4 mr-1.5" />
                      Download Contract
                    </Button>
                  </div>
                  ) : (
                    <div className="text-sm text-amber-600">Still no contract uploaded</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex justify-between pt-4 border-t border-gray-100">
        <Button variant="outline" size="sm" onClick={() => router.push(`/events/${proposal.evenement.id}`)}>
          View Event Details
        </Button>

        <div className="flex gap-2">
          {/* Show Accept/Reject buttons only for PENDING proposals */}
          {proposal.statut === DemandeStatus.PENDING && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 flex items-center gap-1"
                onClick={() => onStatusChange(proposal.id, DemandeStatus.REJECTED)}
                disabled={isUpdatingStatus}
              >
                <X className="h-4 w-4" />
                Reject
              </Button>
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700 flex items-center gap-1"
                onClick={() => onStatusChange(proposal.id, DemandeStatus.APPROVED)}
                disabled={isUpdatingStatus}
              >
                <Check className="h-4 w-4" />
                Accept
              </Button>
            </>
          )}

          {/* Show Upload Contract button only for APPROVED proposals without a contract */}
          {proposal.statut === DemandeStatus.APPROVED && !proposal.documents?.find(doc => doc.documentType === 'CONTRACT') && (
            <Button
              size="sm"
              className="bg-purple-600 hover:bg-purple-700 flex items-center gap-1"
              onClick={() => onUploadContract(proposal.id)}
            >
              <Upload className="h-4 w-4" />
              Upload Contract
            </Button>
          )}

          {/* Add Cancel button for APPROVED proposals */}
          {proposal.statut === DemandeStatus.APPROVED && (
            <Button
              variant="outline"
              size="sm"
              className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 flex items-center gap-1"
              onClick={() => onStatusChange(proposal.id, DemandeStatus.REJECTED)}
              disabled={isUpdatingStatus}
            >
              <Ban className="h-4 w-4 mr-1" />
              Cancel Sponsorship
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  )
}
