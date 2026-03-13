import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { User } from '../models/user.model';
import {
  DonationHistory, DonorEligibility,
  DONATION_INTERVAL_DAYS
} from '../models/blood-request.model';

@Injectable({ providedIn: 'root' })
export class DonorService {

  /**
   * Core business rule: 90-day interval check.
   * Returns eligibility status, days remaining, and next eligible date.
   */
  checkEligibility(lastDonationDate: Date | null): DonorEligibility {
    if (!lastDonationDate) {
      return { isEligible: true, lastDonationDate: null, daysRemaining: 0, nextEligibleDate: null };
    }

    const last = new Date(lastDonationDate);
    const nextEligible = new Date(last);
    nextEligible.setDate(nextEligible.getDate() + DONATION_INTERVAL_DAYS);

    const today = new Date();
    const msRemaining = nextEligible.getTime() - today.getTime();
    const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));
    const isEligible = today >= nextEligible;

    return { isEligible, lastDonationDate: last, daysRemaining, nextEligibleDate: nextEligible };
  }

  /** Record a new donation and update donor profile */
  async recordDonation(
    donorId: string,
    record: Omit<DonationHistory, 'id'>
  ): Promise<void> {
    // Mock: just log it
    console.log(`[MOCK] Recorded donation for donor ${donorId}`, record);
  }

  /** Get donation history for a specific donor */
  getDonorHistory(donorId: string): Observable<DonationHistory[]> {
    return of([]); // Mock: empty history
  }

  /** Admin: Verify a donor */
  async verifyDonor(donorId: string): Promise<void> {
    console.log(`[MOCK] Verified donor ${donorId}`);
  }

  /** Get all donors (for admin panel) — returns mock data */
  getAllDonors(): Observable<User[]> {
    const mockDonors: User[] = [
      { uid: 'd1', email: 'aarav@email.com', displayName: 'Aarav Patel', role: 'donor', phone: '9876543001', bloodGroup: 'A+', city: 'Mumbai', state: 'Maharashtra', address: '12 MG Road', isVerified: true, isEligible: true, lastDonationDate: null, totalDonations: 5, createdAt: new Date(), updatedAt: new Date() },
      { uid: 'd2', email: 'isha@email.com', displayName: 'Isha Reddy', role: 'donor', phone: '9876543002', bloodGroup: 'O-', city: 'Hyderabad', state: 'Telangana', address: '45 Jubilee Hills', isVerified: false, isEligible: true, lastDonationDate: null, totalDonations: 0, createdAt: new Date(), updatedAt: new Date() },
      { uid: 'd3', email: 'rohan@email.com', displayName: 'Rohan Kumar', role: 'donor', phone: '9876543003', bloodGroup: 'B+', city: 'Delhi', state: 'Delhi', address: '78 Connaught Place', isVerified: true, isEligible: false, lastDonationDate: new Date(), totalDonations: 12, createdAt: new Date(), updatedAt: new Date() },
      { uid: 'd4', email: 'ananya@email.com', displayName: 'Ananya Sharma', role: 'donor', phone: '9876543004', bloodGroup: 'AB+', city: 'Bangalore', state: 'Karnataka', address: '9 MG Road', isVerified: false, isEligible: true, lastDonationDate: null, totalDonations: 0, createdAt: new Date(), updatedAt: new Date() },
      { uid: 'd5', email: 'vivek@email.com', displayName: 'Vivek Nair', role: 'donor', phone: '9876543005', bloodGroup: 'O+', city: 'Chennai', state: 'Tamil Nadu', address: '22 Anna Salai', isVerified: true, isEligible: true, lastDonationDate: null, totalDonations: 8, createdAt: new Date(), updatedAt: new Date() },
    ];
    return of(mockDonors);
  }
}
