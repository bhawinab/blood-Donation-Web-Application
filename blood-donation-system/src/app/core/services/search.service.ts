import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, switchMap, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { FormControl } from '@angular/forms';
import { BloodGroup, User } from '../models/user.model';
import { COMPATIBLE_DONORS } from '../models/blood-stock.model';
import { BloodRequest } from '../models/blood-request.model';

export interface DonorSearchFilters {
  bloodGroup?: BloodGroup;
  city?: string;
  eligibleOnly?: boolean;
  availableForEmergency?: boolean;
}

export interface SearchResult {
  donors: User[];
  totalCount: number;
}

@Injectable({ providedIn: 'root' })
export class SearchService {

  private mockDonors: User[] = [
    { uid: 'd1', email: 'aarav@email.com', displayName: 'Aarav Patel', role: 'donor', phone: '9876543001', bloodGroup: 'A+', city: 'Mumbai', state: 'Maharashtra', address: '12 MG Road', isVerified: true, isEligible: true, lastDonationDate: null, totalDonations: 5, createdAt: new Date(), updatedAt: new Date() },
    { uid: 'd2', email: 'isha@email.com', displayName: 'Isha Reddy', role: 'donor', phone: '9876543002', bloodGroup: 'O-', city: 'Hyderabad', state: 'Telangana', address: '45 Jubilee Hills', isVerified: true, isEligible: true, lastDonationDate: null, totalDonations: 3, createdAt: new Date(), updatedAt: new Date() },
    { uid: 'd3', email: 'rohan@email.com', displayName: 'Rohan Kumar', role: 'donor', phone: '9876543003', bloodGroup: 'B+', city: 'Delhi', state: 'Delhi', address: '78 Connaught Place', isVerified: true, isEligible: true, lastDonationDate: null, totalDonations: 12, createdAt: new Date(), updatedAt: new Date() },
    { uid: 'd4', email: 'ananya@email.com', displayName: 'Ananya Sharma', role: 'donor', phone: '9876543004', bloodGroup: 'AB+', city: 'Bangalore', state: 'Karnataka', address: '9 MG Road', isVerified: true, isEligible: true, lastDonationDate: null, totalDonations: 1, createdAt: new Date(), updatedAt: new Date() },
    { uid: 'd5', email: 'vivek@email.com', displayName: 'Vivek Nair', role: 'donor', phone: '9876543005', bloodGroup: 'O+', city: 'Chennai', state: 'Tamil Nadu', address: '22 Anna Salai', isVerified: true, isEligible: true, lastDonationDate: null, totalDonations: 8, createdAt: new Date(), updatedAt: new Date() },
  ];

  searchDonors(filters: DonorSearchFilters): Observable<User[]> {
    let donors = [...this.mockDonors];
    if (filters.bloodGroup) donors = donors.filter(d => d.bloodGroup === filters.bloodGroup);
    if (filters.city) donors = donors.filter(d => d.city.toLowerCase().includes(filters.city!.toLowerCase()));
    if (filters.eligibleOnly) donors = donors.filter(d => d.isEligible);
    return of(donors);
  }

  findCompatibleDonors(recipientBloodGroup: BloodGroup, city?: string): Observable<User[]> {
    const compatibleGroups = COMPATIBLE_DONORS[recipientBloodGroup];
    let donors = this.mockDonors.filter(d => compatibleGroups.includes(d.bloodGroup as BloodGroup) && d.isEligible);
    if (city) donors = donors.filter(d => d.city.toLowerCase().includes(city.toLowerCase()));
    return of(donors);
  }

  createReactiveSearch(
    searchControl: FormControl,
    bloodGroup?: BloodGroup
  ): Observable<User[]> {
    return searchControl.valueChanges.pipe(
      debounceTime(350),
      distinctUntilChanged(),
      switchMap((city: string) => {
        return this.searchDonors({ bloodGroup, city: city?.trim(), eligibleOnly: false });
      })
    );
  }

  searchRequests(bloodGroup?: BloodGroup, city?: string): Observable<BloodRequest[]> {
    return of([]);
  }
}
