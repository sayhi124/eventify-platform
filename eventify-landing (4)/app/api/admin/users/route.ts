import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import AuthService from "@/services/auth-service"

export async function GET(request: NextRequest) {
  try {
    // Check if user is authenticated and is admin
    const token = request.headers.get("authorization")?.split(" ")[1]
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const isAdmin = await AuthService.hasRole("ADMIN")
    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // TODO: Replace with actual database query
    // For now, return mock data
    const mockUsers = [
      {
        id: 1,
        name: "John Doe",
        email: "john@example.com",
        role: "USER",
        creationDate: "2024-01-01T00:00:00Z",
      },
      {
        id: 2,
        name: "Jane Smith",
        email: "jane@example.com",
        role: "ORGANIZER",
        creationDate: "2024-01-02T00:00:00Z",
      },
      // Add more mock users as needed
    ]

    return NextResponse.json(mockUsers)
  } catch (error) {
    console.error("Error in GET /api/admin/users:", error)
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check if user is authenticated and is admin
    const token = request.headers.get("authorization")?.split(" ")[1]
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const isAdmin = await AuthService.hasRole("ADMIN")
    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    
    // TODO: Add validation for required fields
    if (!body.name || !body.email || !body.role) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // TODO: Replace with actual database operation
    // For now, return mock response
    const newUser = {
      id: Math.floor(Math.random() * 1000),
      ...body,
      creationDate: new Date().toISOString(),
    }

    return NextResponse.json(newUser, { status: 201 })
  } catch (error) {
    console.error("Error in POST /api/admin/users:", error)
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    )
  }
} 