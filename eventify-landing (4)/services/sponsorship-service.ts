import apiClient from "./api-client"
import AuthService, { type SponsorInfo } from "./auth-service"

export enum DemandeStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export enum PackSponsoring {
  BRONZE = "BRONZE",
  SILVER = "SILVER",
  GOLD = "GOLD",
  CUSTOM = "CUSTOM",
}

export interface DemandeSponsoring {
  id: number
  montant: number
  pack: PackSponsoring
  sponsorBenefits: string
  date: string
  statut: DemandeStatus
  documents: DocumentFile[]
  sponsor: {
    id: number
    name?: string
    companyName?: string
  }
  evenement: {
    id: number
    titre: string
    date: string
    lieu: string
    description?: string
    image?: string
  }
}

export interface DocumentFile {
  id: number
  filename: string
  contentType: string
  documentType: 'CONTRACT' | 'REPORT'
  data: string
}

export interface Sponsor {
  id: number
  name?: string
  companyName?: string
  user_email: string
  user_name: string
  user_profileImage?: {
    id: number
    name: string
    type: string
    data: string
  } | null
  industry: string
  website: string | null
  contactPhone: string | null
  verified: boolean
  logo: {
    id: number
    name: string
    type: string
    data: string
  } | null
}

class SponsorshipService {
  // Get sponsor by user ID
  async getSponsorByUserId(userId: number): Promise<SponsorInfo | null> {
    try {
      console.log(`Fetching sponsor for user ID: ${userId}`)
      const response = await apiClient.get<SponsorInfo>(`/sponsors/user/${userId}`)
      console.log("Sponsor data:", response.data)
      return response.data
    } catch (error) {
      console.error("Error fetching sponsor by user ID:", error)
      return null
    }
  }

  // Get current sponsor
  async getCurrentSponsor(): Promise<SponsorInfo | null> {
    return await AuthService.getCurrentSponsor()
  }

  // Get all sponsors
  async getAllSponsors(): Promise<Sponsor[]> {
    try {
      console.log("Fetching all sponsors")
      const response = await apiClient.get<Sponsor[]>(`/sponsors/getAll`)
      console.log("All sponsors data:", response.data)

      // Ensure each sponsor has a name property
      const processedSponsors = response.data.map((sponsor) => {
        if (!sponsor.name && !sponsor.companyName) {
          console.log(`Sponsor #${sponsor.id} has no name, using default`)
          return { ...sponsor, name: `Sponsor #${sponsor.id}` }
        }
        return sponsor
      })

      console.log("Processed sponsors:", processedSponsors)
      return processedSponsors
    } catch (error) {
      console.error("Error fetching all sponsors:", error)
      return []
    }
  }

  // Get sponsorship proposals for a sponsor
  async getSponsorProposals(sponsorId: number): Promise<DemandeSponsoring[]> {
    try {
      console.log(`Fetching proposals for sponsor ID: ${sponsorId}`)
      const response = await apiClient.get<DemandeSponsoring[]>(`/demandes-sponsoring/sponsor/${sponsorId}`)
      console.log("Proposals data:", response.data)
      return response.data
    } catch (error) {
      console.error("Error fetching sponsor proposals:", error)
      return []
    }
  }

  // Get sponsorship proposals for an event
  async getEventProposals(eventId: number): Promise<DemandeSponsoring[]> {
    try {
      console.log(`Fetching proposals for event ID: ${eventId}`)
      const response = await apiClient.get<DemandeSponsoring[]>(`/demandes-sponsoring/by-event/${eventId}`)
      console.log("Event proposals data:", response.data)
      return response.data
    } catch (error) {
      console.error("Error fetching event proposals:", error)
      return []
    }
  }

  // Create a new sponsorship proposal
  async createProposal(
    proposal: Partial<DemandeSponsoring>,
    sponsorId: number,
    eventId: number,
  ): Promise<DemandeSponsoring | null> {
    try {
      console.log(`Creating proposal for sponsor ID: ${sponsorId} and event ID: ${eventId}`)
      console.log("Proposal data:", proposal)

      const response = await apiClient.post<DemandeSponsoring>(
        `/demandes-sponsoring/create?sponsorId=${sponsorId}&eventId=${eventId}`,
        proposal,
      )

      console.log("Create proposal response:", response.data)
      return response.data
    } catch (error) {
      console.error("Error creating proposal:", error)
      return null
    }
  }

  // Update proposal status
  async updateProposalStatus(proposalId: number, status: DemandeStatus): Promise<DemandeSponsoring | null> {
    try {
      const response = await apiClient.put<DemandeSponsoring>(
        `/demandes-sponsoring/${proposalId}/status?status=${status}`,
      )
      return response.data
    } catch (error) {
      console.error("Error updating proposal status:", error)
      return null
    }
  }

  // Upload contract
  async uploadContract(proposalId: number, file: File): Promise<DemandeSponsoring | null> {
    try {
      const formData = new FormData()
      formData.append("file", file)
      console.log("Uploading contract to API with:", file, proposalId)
      const response = await apiClient.post<DemandeSponsoring>(
        `/demandes-sponsoring/${proposalId}/upload-contract`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      )
      return response.data
    } catch (error) {
      console.error("Error uploading contract:", error)
      return null
    }
  }

  // Upload report
  async uploadReport(proposalId: number, file: File): Promise<DemandeSponsoring | null> {
    try {
      const formData = new FormData()
      formData.append("file", file)
      console.log("Uploading report to API with:", file, proposalId)
      const response = await apiClient.post<DemandeSponsoring>(
        `/demandes-sponsoring/${proposalId}/upload-report`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      )
      return response.data
    } catch (error) {
      console.error("Error uploading report:", error)
      return null
    }
  }

  // Download contract
  async downloadContract(proposalId: number): Promise<Blob | null> {
    try {
      const response = await apiClient.get(`/demandes-sponsoring/${proposalId}/contract`, {
        responseType: 'blob'
      })
      return response.data
    } catch (error) {
      console.error("Error downloading contract:", error)
      return null
    }
  }

  // Download report
  async downloadReport(proposalId: number): Promise<Blob | null> {
    try {
      const response = await apiClient.get(`/demandes-sponsoring/${proposalId}/report`, {
        responseType: 'blob'
      })
      return response.data
    } catch (error) {
      console.error("Error downloading report:", error)
      return null
    }
  }

  // Helper method to get document by type
  getDocumentByType(proposal: DemandeSponsoring, type: 'CONTRACT' | 'REPORT'): DocumentFile | undefined {
    return proposal.documents?.find(doc => doc.documentType === type)
  }
}

export default new SponsorshipService()
