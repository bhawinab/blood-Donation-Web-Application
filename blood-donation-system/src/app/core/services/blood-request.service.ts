import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { BloodRequest, RequestStatus, RequestUrgency } from '../models/blood-request.model';
import { BloodGroup } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class BloodRequestService {

  private mockRequests: BloodRequest[] = [
    { id: 'req1', recipientId: 'r1', recipientName: 'Dr. Sharma', recipientPhone: '9876543210', bloodGroup: 'O-' as BloodGroup, unitsRequired: 3, unitsFulfilled: 0, urgency: 'critical' as RequestUrgency, hospitalName: 'City Hospital', city: 'Mumbai', state: 'Maharashtra', address: 'Andheri West', status: 'open' as RequestStatus, notes: 'Accident trauma - urgent need', respondedDonors: [], createdAt: new Date(Date.now() - 3600000), updatedAt: new Date(), requiredBy: new Date(Date.now() + 86400000) },
    { id: 'req2', recipientId: 'r2', recipientName: 'Dr. Patel', recipientPhone: '9876543211', bloodGroup: 'A+' as BloodGroup, unitsRequired: 2, unitsFulfilled: 1, urgency: 'urgent' as RequestUrgency, hospitalName: 'Apollo Hospital', city: 'Delhi', state: 'Delhi', address: 'Saket', status: 'open' as RequestStatus, notes: 'Scheduled surgery', respondedDonors: [], createdAt: new Date(Date.now() - 7200000), updatedAt: new Date(), requiredBy: new Date(Date.now() + 172800000) },
    { id: 'req3', recipientId: 'r3', recipientName: 'Dr. Reddy', recipientPhone: '9876543212', bloodGroup: 'B+' as BloodGroup, unitsRequired: 1, unitsFulfilled: 0, urgency: 'normal' as RequestUrgency, hospitalName: 'Fortis Hospital', city: 'Bangalore', state: 'Karnataka', address: 'Koramangala', status: 'open' as RequestStatus, notes: 'Regular transfusion', respondedDonors: [], createdAt: new Date(Date.now() - 14400000), updatedAt: new Date(), requiredBy: new Date(Date.now() + 259200000) },
  ];

  getLiveRequests(): Observable<BloodRequest[]> {
    return of(this.mockRequests.filter(r => r.status === 'open'));
  }

  getMyRequests(recipientId: string): Observable<BloodRequest[]> {
    return of(this.mockRequests.filter(r => r.recipientId === recipientId));
  }

  getCriticalRequests(): Observable<BloodRequest[]> {
    return of(this.mockRequests.filter(r => r.status === 'open' && r.urgency === 'critical'));
  }

  getRequestsByBloodGroup(bloodGroup: BloodGroup): Observable<BloodRequest[]> {
    return of(this.mockRequests.filter(r => r.bloodGroup === bloodGroup && r.status === 'open'));
  }

  async createRequest(request: Omit<BloodRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'unitsFulfilled'>): Promise<string> {
    const id = 'req' + Date.now();
    this.mockRequests.push({ ...request, id, status: 'open', unitsFulfilled: 0, respondedDonors: [], createdAt: new Date(), updatedAt: new Date() } as BloodRequest);
    return id;
  }

  async respondToRequest(requestId: string, donorId: string): Promise<void> {
    const req = this.mockRequests.find(r => r.id === requestId);
    if (req && req.respondedDonors) { req.respondedDonors.push(donorId); req.updatedAt = new Date(); }
  }

  async fulfillRequest(requestId: string, unitsFulfilled: number): Promise<void> {
    const req = this.mockRequests.find(r => r.id === requestId);
    if (req) { req.unitsFulfilled = unitsFulfilled; req.status = 'fulfilled'; req.updatedAt = new Date(); }
  }

  async cancelRequest(requestId: string): Promise<void> {
    const req = this.mockRequests.find(r => r.id === requestId);
    if (req) { req.status = 'cancelled'; req.updatedAt = new Date(); }
  }
}
