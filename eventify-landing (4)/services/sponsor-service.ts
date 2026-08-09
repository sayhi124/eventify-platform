import { type SponsorInfo } from "@/services/auth-service"

class SponsorService {
  private static instance: SponsorService;
  private baseUrl = 'http://localhost:9090/event/api/sponsors';

  private constructor() {}

  public static getInstance(): SponsorService {
    if (!SponsorService.instance) {
      SponsorService.instance = new SponsorService();
    }
    return SponsorService.instance;
  }

  async getSponsorId(userId: number): Promise<number> {
    try {
      const response = await fetch(`${this.baseUrl}/user/${userId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to get sponsor ID');
      }

      const data = await response.json();
      return data.id;
    } catch (error) {
      console.error('Error getting sponsor ID:', error);
      throw error;
    }
  }

  async getSponsorByUserId(userId: number): Promise<SponsorInfo | null> {
    try {
      const response = await fetch(`${this.baseUrl}/user/${userId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error('Failed to get sponsor data');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting sponsor data:', error);
      throw error;
    }
  }

  async updateSponsorDetails(sponsorId: number, details: {
    companyName: string;
    industry: string;
    website: string;
    contactPhone: string;
  }): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/updateSponsor/${sponsorId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(details)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to update sponsor details');
      }

      return true;
    } catch (error) {
      console.error('Error updating sponsor details:', error);
      throw error;
    }
  }

  async uploadLogo(userId: number, file: File): Promise<boolean> {
    try {
      const sponsorId = await this.getSponsorId(userId);
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${this.baseUrl}/${sponsorId}/logo`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to upload logo');
      }

      return true;
    } catch (error) {
      console.error('Error uploading sponsor logo:', error);
      throw error;
    }
  }

  async getLogo(sponsorId: number): Promise<string | null> {
    try {
      const response = await fetch(`${this.baseUrl}/${sponsorId}/logo`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null; // No logo found
        }
        throw new Error('Failed to get logo');
      }

      const blob = await response.blob();
      return URL.createObjectURL(blob);
    } catch (error) {
      console.error('Error getting sponsor logo:', error);
      throw error;
    }
  }

  async deleteLogo(userId: number): Promise<boolean> {
    try {
      const sponsorId = await this.getSponsorId(userId);
      const response = await fetch(`${this.baseUrl}/${sponsorId}/logo`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to delete logo');
      }

      return true;
    } catch (error) {
      console.error('Error deleting sponsor logo:', error);
      throw error;
    }
  }
}

export default SponsorService.getInstance(); 