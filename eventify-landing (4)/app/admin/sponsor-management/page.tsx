"use client"

import { useState, useEffect } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Check, X, Calendar } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

export default function SponsorManagementPage() {
  const [sponsors, setSponsors] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    fetchSponsors()
  }, [])

  const fetchSponsors = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("http://localhost:9090/event/api/admin/pending", {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      const data = await response.json()
      setSponsors(Array.isArray(data) ? data : [])
    } catch (error) {
      setSponsors([])
      toast({ title: "Error", description: "Failed to fetch sponsors.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleAccept = async (id: number) => {
    if (!confirm("Are you sure you want to accept this sponsor?")) return
    try {
      const response = await fetch(`http://localhost:9090/event/api/admin/verify/${id}`, {
        method: "POST",
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      toast({ title: "Sponsor accepted!", description: "Sponsor has been verified.", variant: "default" })
      fetchSponsors()
    } catch (error) {
      toast({ title: "Error", description: "Failed to accept sponsor.", variant: "destructive" })
    }
  }

  const handleReject = async (id: number) => {
    if (!confirm("Are you sure you want to reject this sponsor? This action cannot be undone.")) return
    try {
      const response = await fetch(`http://localhost:9090/event/api/admin/${id}/reject`, {
        method: "DELETE",
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      if (!response.ok && response.status !== 204) throw new Error(`HTTP error! status: ${response.status}`)
      toast({ title: "Sponsor rejected!", description: "Sponsor has been removed.", variant: "default" })
      fetchSponsors()
    } catch (error) {
      toast({ title: "Error", description: "Failed to reject sponsor.", variant: "destructive" })
    }
  }

  const filteredSponsors = sponsors.filter((s) =>
    s.user_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.user_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.companyName || "").toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center">
          <div className="w-10 h-10 mr-2 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
            <Calendar className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-purple-800">
            Sponsor Management
          </h1>
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <div className="relative flex-1">
          <Input
            placeholder="Search sponsors..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      <div className="border rounded-lg shadow-lg bg-white max-h-[600px] overflow-y-auto custom-scrollbar">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="py-4 px-4 text-base">Profile</TableHead>
              <TableHead className="py-4 px-4 text-base">Name</TableHead>
              <TableHead className="py-4 px-4 text-base">Email</TableHead>
              <TableHead className="py-4 px-4 text-base">Company</TableHead>
              <TableHead className="py-4 px-4 text-base">Industry</TableHead>
              <TableHead className="py-4 px-4 text-base">Website</TableHead>
              <TableHead className="py-4 px-4 text-base">Contact</TableHead>
              <TableHead className="w-[140px] py-4 px-4 text-base">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  <div className="flex justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-600"></div>
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredSponsors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                  No pending sponsors found
                </TableCell>
              </TableRow>
            ) : (
              filteredSponsors.map((sponsor) => (
                <TableRow key={sponsor.id} className="hover:bg-gray-50 transition-colors group">
                  <TableCell className="py-3 px-4">
                    {sponsor.user_profileImage ? (
                      <div className="w-10 h-10 relative">
                        <img
                          src={sponsor.user_profileImage.data ? 
                            `data:${sponsor.user_profileImage.type};base64,${sponsor.user_profileImage.data}` :
                            `/placeholder.svg?height=40&width=40&text=${encodeURIComponent(sponsor.user_name.charAt(0))}`
                          }
                          alt={sponsor.user_name}
                          className="rounded-full w-full h-full object-cover border border-gray-200 shadow-sm group-hover:shadow-md transition-shadow"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.onerror = null; // Prevent infinite loop
                            target.src = `/placeholder.svg?height=40&width=40&text=${encodeURIComponent(sponsor.user_name.charAt(0))}`;
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
                        <span className="text-white font-medium">
                          {sponsor.user_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="py-3 px-4 font-medium text-gray-900">{sponsor.user_name}</TableCell>
                  <TableCell className="py-3 px-4 text-gray-700">{sponsor.user_email}</TableCell>
                  <TableCell className="py-3 px-4 text-gray-700">{sponsor.companyName}</TableCell>
                  <TableCell className="py-3 px-4 text-gray-700">{sponsor.industry}</TableCell>
                  <TableCell className="py-3 px-4 text-blue-700 underline">{sponsor.website || '-'}</TableCell>
                  <TableCell className="py-3 px-4 text-gray-700">{sponsor.contactPhone || '-'}</TableCell>
                  <TableCell className="py-3 px-4 flex gap-2">
                    <button
                      onClick={() => handleAccept(sponsor.id)}
                      className="w-8 h-8 flex items-center justify-center rounded-full bg-green-500 hover:bg-green-600 transition-colors shadow text-white focus:outline-none focus:ring-2 focus:ring-green-300"
                      title="Accept sponsor"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleReject(sponsor.id)}
                      className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500 hover:bg-red-600 transition-colors shadow text-white focus:outline-none focus:ring-2 focus:ring-red-300"
                      title="Reject sponsor"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
} 