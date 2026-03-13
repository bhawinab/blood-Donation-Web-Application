import { BloodGroup, GeoPoint } from './user.model';

export type RequestUrgency = 'critical' | 'urgent' | 'normal';
export type RequestStatus = 'open' | 'fulfilled' | 'cancelled' | 'expired';

export interface BloodRequest {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientPhone: string;
  hospitalName: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  unitsFulfilled: number;
  urgency: RequestUrgency;
  status: RequestStatus;
  city: string;
  state: string;
  address: string;
  location?: GeoPoint;
  notes?: string;
  requiredBy: Date;
  createdAt: Date;
  updatedAt: Date;
  respondedDonors?: string[];   // Array of donor UIDs who responded
  fulfilledAt?: Date;
}

export interface DonationHistory {
  id: string;
  donorId: string;
  requestId?: string;
  bloodBankId?: string;
  bloodBankName?: string;
  unitsGiven: number;
  donationDate: Date;
  certificateUrl?: string;
  notes?: string;
}

export interface DonorEligibility {
  isEligible: boolean;
  lastDonationDate: Date | null;
  daysRemaining: number;        // Days until next eligible donation
  nextEligibleDate: Date | null;
}

export const DONATION_INTERVAL_DAYS = 90;
