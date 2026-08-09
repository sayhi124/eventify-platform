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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MoreHorizontal, Search, Plus, Calendar, Trash2 } from "lucide-react"
import toast, { Toaster } from "react-hot-toast"
import AuthService, { type UserInfo } from "@/services/auth-service"
import Image from "next/image"

export default function UsersPage() {
  const [users, setUsers] = useState<UserInfo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("http://localhost:9090/event/api/admin/GetAllUsers", {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const data = await response.json()
      const transformedUsers = data.map((user: any) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        creationDate: user.creationDate,
        role: user.role,
        profileImage: user.profileImage ? 
          `data:${user.profileImage.type.split(';')[0]};base64,${user.profileImage.data}` 
          : null,
        authorities: user.authorities || [],
        events: user.events || []
      }))
      setUsers(transformedUsers)
    } catch (error) {
      console.error("Error fetching users:", error)
      setUsers([])
      toast.error("Failed to fetch users. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteUser = async (userId: number) => {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) return

    try {
      const response = await fetch(`http://localhost:9090/event/api/admin/delete-user/${userId}`, {
        method: "DELETE",
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      toast.success("User deleted successfully!")
      fetchUsers()
    } catch (error) {
      console.error("Error deleting user:", error)
      toast.error("Failed to delete user. Please try again.")
    }
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesRole = roleFilter === "all" || user.role === roleFilter
    return matchesSearch && matchesRole
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center">
          <div className="w-10 h-10 mr-2 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
            <Calendar className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-purple-800">
            User Management
          </h1>
        </div>
        <Button className="bg-purple-600 hover:bg-purple-700">
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="ADMIN">Admin</SelectItem>
            <SelectItem value="PRINCIPAL">Principal</SelectItem>
            <SelectItem value="ORGANIZER">Organizer</SelectItem>
            <SelectItem value="SPONSOR">Sponsor</SelectItem>
            <SelectItem value="USER">User</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-lg shadow-lg bg-white max-h-[600px] overflow-y-auto custom-scrollbar">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="py-4 px-4 text-base">Profile</TableHead>
              <TableHead className="py-4 px-4 text-base">Name</TableHead>
              <TableHead className="py-4 px-4 text-base">Email</TableHead>
              <TableHead className="py-4 px-4 text-base">Role</TableHead>
              <TableHead className="py-4 px-4 text-base">Created At</TableHead>
              <TableHead className="w-[100px] py-4 px-4 text-base">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  <div className="flex justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-600"></div>
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                  No users found
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.id} className="hover:bg-gray-50 transition-colors group">
                  <TableCell className="py-3 px-4">
                    {user.profileImage ? (
                      <div className="w-10 h-10 relative">
                        <img
                          src={user.profileImage}
                          alt={user.name}
                          className="rounded-full w-full h-full object-cover border border-gray-200 shadow-sm group-hover:shadow-md transition-shadow"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            target.parentElement?.classList.add('bg-gradient-to-r', 'from-purple-600', 'to-purple-800', 'rounded-full', 'flex', 'items-center', 'justify-center');
                            const fallback = document.createElement('span');
                            fallback.className = 'text-white font-medium';
                            fallback.textContent = user.name.charAt(0).toUpperCase();
                            target.parentElement?.appendChild(fallback);
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
                        <span className="text-white font-medium">
                          {user.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="py-3 px-4 font-medium text-gray-900">{user.name}</TableCell>
                  <TableCell className="py-3 px-4 text-gray-700">{user.email}</TableCell>
                  <TableCell className="py-3 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                      {user.role}
                    </span>
                  </TableCell>
                  <TableCell className="py-3 px-4 text-gray-600">
                    {new Date(user.creationDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="py-3 px-4">
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500 hover:bg-red-600 transition-colors shadow text-white mx-auto focus:outline-none focus:ring-2 focus:ring-red-300"
                      title="Delete user"
                    >
                      <Trash2 className="w-4 h-4" />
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