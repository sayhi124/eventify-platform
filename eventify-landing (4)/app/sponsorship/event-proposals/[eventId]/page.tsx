"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter, useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Calendar,
  MapPin,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Package,
  FileText,
  Download,
  Upload,
  FileSpreadsheet,
  ArrowLeft,
  Building2,
  Plus,
} from "lucide-react"
import AuthService from "@/services/auth-service"
import EventService, { type Event } from "@/services/event-service"
import SponsorshipService, {
  type DemandeSponsoring,
  DemandeStatus,
  PackSponsoring,
} from "@/services/sponsorship-service"
import DashboardNavbar from "@/components/dashboard-navbar"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent } from "@/components/ui/tabs"

export default function EventProposalsPage() {
  const router = useRouter()
  const params = useParams()
  const eventId = params.eventId ? Number.parseInt(params.eventId as string) : null

  const [isLoading, setIsLoading] = useState(true)
  const [event, setEvent] = useState<Event | null>(null)
  const [proposals, setProposals] = useState<DemandeSponsoring[]>([])
  const [filteredProposals, setFilteredProposals] = useState<DemandeSponsoring[]>([])
  const [currentProposalIndex, setCurrentProposalIndex] = useState(0)
  const [activeFilter, setActiveFilter] = useState<DemandeStatus | "ALL">("ALL")
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [selectedProposalId, setSelectedProposalId] = useState<number | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadType, setUploadType] = useState<"contract" | "report">("contract")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [isPrincipal, setIsPrincipal] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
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

        // Check if user is a principal organizer
        let isPrincipal = false

        // Check in authorities array first
        if (user.authorities && Array.isArray(user.authorities)) {
          isPrincipal = user.authorities.some((auth) => auth.authority === "ROLE_PRINCIPAL")
        }

        // Then check role field directly
        if (!isPrincipal && user.role === "ROLE_PRINCIPAL") {
          isPrincipal = true
        }

        // Also check token directly as a fallback
        if (!isPrincipal) {
          const token = localStorage.getItem("token")
          if (token) {
            try {
              const decodedToken = AuthService.decodeToken(token)
              if (decodedToken && decodedToken.role === "ROLE_PRINCIPAL") {
                isPrincipal = true
              }
            } catch (error) {
              console.error("Error decoding token:", error)
            }
          }
        }

        if (!isPrincipal) {
          console.log("User is not a principal organizer, redirecting to dashboard")
          toast({
            title: "Access Denied",
            description: "You need a principal organizer account to access this page.",
            variant: "destructive",
          })
          router.push("/dashboard")
          return
        }

        // Fetch event details
        if (eventId) {
          try {
            const eventData = await EventService.getEventById(eventId)
            console.log("Fetched event:", eventData)
            setEvent(eventData)
          } catch (error) {
            console.error("Error fetching event:", error)
            toast({
              title: "Error",
              description: "Failed to fetch event details. Please try again.",
              variant: "destructive",
            })
          }

          // Fetch proposals for this event
          try {
            const eventProposals = await SponsorshipService.getEventProposals(eventId)
            console.log("Fetched event proposals:", eventProposals)

            if (eventProposals && eventProposals.length > 0) {
              setProposals(eventProposals)
            } else {
              console.log("No proposals found for this event")
              setProposals([])
            }
          } catch (error) {
            console.error("Error fetching proposals:", error)
            setProposals([])
          }
        }

        setIsPrincipal(isPrincipal)
      } catch (error) {
        console.error("Error loading data:", error)
        setAuthError("Error loading data. Please try again later.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [eventId, router])

  // Filter proposals when activeFilter changes
  useEffect(() => {
    filterProposals(activeFilter)
  }, [activeFilter, proposals])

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

  const handleUpload = (proposalId: number, type: "contract" | "report") => {
    setSelectedProposalId(proposalId)
    setUploadType(type)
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

    try {
      setIsUploading(true)
      const file = fileInputRef.current.files[0]

      let updatedProposal: DemandeSponsoring | null = null

      if (uploadType === "contract") {
        updatedProposal = await SponsorshipService.uploadContract(selectedProposalId, file)
      } else {
        updatedProposal = await SponsorshipService.uploadReport(selectedProposalId, file)
      }

      if (updatedProposal) {
        // Update proposals list
        const updatedProposals = proposals.map((p) =>
          p.id === selectedProposalId ? updatedProposal! : p
        )

        setProposals(updatedProposals)

        toast({
          title: `${uploadType === "contract" ? "Contract" : "Report"} uploaded`,
          description: `Your ${uploadType} has been uploaded successfully.`,
          variant: "default",
        })

        setUploadDialogOpen(false)

        // Re-apply filter
        filterProposals(activeFilter)
      }
    } catch (error) {
      console.error(`Error uploading ${uploadType}:`, error)
      toast({
        title: "Error",
        description: `Failed to upload ${uploadType}. Please try again.`,
        variant: "destructive",
      })
    } finally {
      setIsUploading(false)
    }
  }

  // Function to download a file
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

  // Check if event date has passed
  const hasEventPassed = (eventDate: string): boolean => {
    const date = new Date(eventDate)
    const today = new Date()
    return date < today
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

  return (
    <>
      <DashboardNavbar />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button variant="outline" onClick={() => router.push("/sponsorship")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Sponsorship Dashboard
          </Button>

          <h1 className="text-3xl font-bold">
            {event ? `Sponsorship Proposals for ${event.titre}` : "Event Sponsorship Proposals"}
          </h1>

          {event && (
            <div className="flex flex-wrap gap-4 mt-2 text-gray-600">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-1" />
                <span>{format(new Date(event.date), "MMMM d, yyyy")}</span>
              </div>
              <div className="flex items-center">
                <MapPin className="h-4 w-4 mr-1" />
                <span>{event.lieu}</span>
              </div>
            </div>
          )}
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Sponsorship Proposals</CardTitle>
              <CardDescription>Manage sponsorship proposals for this event</CardDescription>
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
            <Tabs defaultValue="proposals" className="w-full">
              <TabsContent value="proposals">
                {filteredProposals.length > 0 ? (
                  <div className="relative">
                    {/* Proposal Card */}
                    <OrganizerProposalCard
                      proposal={filteredProposals[currentProposalIndex]}
                      onUpload={handleUpload}
                      handleDownload={handleDownload}
                      hasEventPassed={hasEventPassed}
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
                        ? "This event hasn't received any sponsorship proposals yet."
                        : activeFilter === "PENDING"
                        ? "No pending proposals for this event."
                        : activeFilter === "APPROVED"
                        ? "No approved proposals for this event."
                        : "No rejected proposals for this event."}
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
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload {uploadType === "contract" ? "Contract" : "Report"}</DialogTitle>
            <DialogDescription>
              Upload the {uploadType === "contract" ? "sponsorship contract" : "sponsorship report"} for this proposal.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Input
                type="file"
                id="file"
                ref={fileInputRef}
                accept={uploadType === "contract" ? ".pdf,.doc,.docx" : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleFileUpload} disabled={isUploading} className="bg-purple-600 hover:bg-purple-700">
                {isUploading ? "Uploading..." : `Upload ${uploadType === "contract" ? "Contract" : "Report"}`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

interface ProposalCardProps {
  proposal: DemandeSponsoring
  onUpload: (id: number, type: "contract" | "report") => void
  handleDownload: (id: number, type: "contract" | "report") => void
  hasEventPassed: (date: string) => boolean
  isPrincipal: boolean
}

function OrganizerProposalCard({
  proposal,
  onUpload,
  handleDownload,
  hasEventPassed,
  isPrincipal,
}: ProposalCardProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const eventPassed = hasEventPassed(proposal.evenement.date)
  const contract = proposal.documents?.find(doc => doc.documentType === 'CONTRACT')
  const report = proposal.documents?.find(doc => doc.documentType === 'REPORT')

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Event Info */}
          <div className="flex items-start mb-4">
            <div className="bg-purple-100 p-2 rounded-full mr-3 mt-1">
              <Calendar className="h-5 w-5 text-purple-600" />
              </div>
              <div>
              <div className="font-medium mb-1">Event Details</div>
              <div className="text-sm text-gray-700">
                <div>{proposal.evenement.titre}</div>
                <div className="text-gray-500">
                  {formatDate(proposal.evenement.date)} • {proposal.evenement.lieu}
                </div>
              </div>
              </div>
            </div>

          {/* Sponsor Info */}
          <div className="flex items-start mb-4">
            <div className="bg-purple-100 p-2 rounded-full mr-3 mt-1">
              <Building2 className="h-5 w-5 text-purple-600" />
              </div>
              <div>
              <div className="font-medium mb-1">Sponsor</div>
              <div className="text-sm text-gray-700">
                {proposal.sponsor.companyName || proposal.sponsor.name}
              </div>
              </div>
            </div>

          {/* Proposal Details */}
          <div className="flex items-start mb-4">
            <div className="bg-purple-100 p-2 rounded-full mr-3 mt-1">
              <DollarSign className="h-5 w-5 text-purple-600" />
              </div>
              <div>
              <div className="font-medium mb-1">Proposal Details</div>
              <div className="text-sm text-gray-700">
                <div>Amount: ${proposal.montant}</div>
                <div>Package: {proposal.pack}</div>
              </div>
            </div>
          </div>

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
              <div className="flex items-start mb-4">
                <div className="bg-purple-100 p-2 rounded-full mr-3 mt-1">
                  <FileText className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <div className="font-medium mb-1">Contract</div>
                {contract ? (
                    <div className="flex flex-col gap-2">
                      <div className="text-sm text-green-600 flex items-center">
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

            {/* Report section - only show for approved proposals where event has passed */}
            {proposal.statut === DemandeStatus.APPROVED && eventPassed && (
              <div className="flex items-start">
                <div className="bg-purple-100 p-2 rounded-full mr-3 mt-1">
                  <FileSpreadsheet className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <div className="font-medium mb-1">Sponsorship Report</div>
                {report ? (
                    <div className="flex flex-col gap-2">
                      <div className="text-sm text-green-600 flex items-center">
                        <FileSpreadsheet className="h-4 w-4 mr-1" />
                        Report uploaded successfully
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="inline-flex items-center text-purple-700 border-purple-200 hover:bg-purple-50 hover:text-purple-800"
                      onClick={() => handleDownload(proposal.id, "report")}
                      >
                        <Download className="h-4 w-4 mr-1.5" />
                        Download Report
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                    <div className="text-sm text-amber-600">
                      {isPrincipal ? "No report uploaded yet" : "Waiting for organizer to upload report"}
                    </div>
                    {isPrincipal && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="inline-flex items-center text-purple-700 border-purple-200 hover:bg-purple-50 hover:text-purple-800"
                        onClick={() => onUpload(proposal.id, "report")}
                      >
                        <Upload className="h-4 w-4 mr-1.5" />
                        Upload Report
                      </Button>
                    )}
                    </div>
                  )}
                </div>
              </div>
            )}
        </div>
      </CardContent>

      <CardFooter className="flex justify-between pt-4 border-t border-gray-100">
        <div className="text-sm text-gray-500">
          {proposal.statut === DemandeStatus.PENDING && <span>Waiting for sponsor to respond</span>}
          {proposal.statut === DemandeStatus.APPROVED && !contract && (
            <span>Waiting for sponsor to upload contract</span>
          )}
          {proposal.statut === DemandeStatus.APPROVED && contract && !eventPassed && (
            <span>Contract uploaded, event is upcoming</span>
          )}
          {proposal.statut === DemandeStatus.APPROVED && eventPassed && !report && (
            <span>Event completed, report needed</span>
          )}
          {proposal.statut === DemandeStatus.APPROVED && eventPassed && report && (
            <span>Sponsorship completed</span>
          )}
          {proposal.statut === DemandeStatus.REJECTED && <span>Proposal was rejected by the sponsor</span>}
        </div>

        <div className="flex gap-2">
          {/* For APPROVED proposals with event passed but no report, show upload report button */}
          {proposal.statut === DemandeStatus.APPROVED && eventPassed && !report && (
            <Button
              size="sm"
              className="bg-purple-600 hover:bg-purple-700 flex items-center gap-1"
              onClick={() => onUpload(proposal.id, "report")}
            >
              <Upload className="h-4 w-4 mr-1" />
              Upload Report
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  )
}
