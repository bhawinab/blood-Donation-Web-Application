import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { BloodStock, BloodBank, getStockStatus, BLOOD_GROUPS } from '../models/blood-stock.model';
import { BloodGroup } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class BloodStockService {

  private mockStock: BloodStock[] = [
    { id: 'bs1', bloodGroup: 'A+', units: 45, bloodBankId: 'bb1', bloodBankName: 'Central Blood Bank', city: 'Mumbai', batchNumber: 'BATCH-001', collectedDate: new Date(), expiryDate: new Date(Date.now() + 30*86400000), status: 'adequate', updatedAt: new Date() },
    { id: 'bs2', bloodGroup: 'O+', units: 12, bloodBankId: 'bb2', bloodBankName: 'City Hospital', city: 'Delhi', batchNumber: 'BATCH-002', collectedDate: new Date(), expiryDate: new Date(Date.now() + 20*86400000), status: 'low', updatedAt: new Date() },
    { id: 'bs3', bloodGroup: 'B+', units: 30, bloodBankId: 'bb1', bloodBankName: 'Central Blood Bank', city: 'Mumbai', batchNumber: 'BATCH-003', collectedDate: new Date(), expiryDate: new Date(Date.now() + 25*86400000), status: 'adequate', updatedAt: new Date() },
    { id: 'bs4', bloodGroup: 'AB+', units: 5, bloodBankId: 'bb3', bloodBankName: 'Red Cross', city: 'Chennai', batchNumber: 'BATCH-004', collectedDate: new Date(), expiryDate: new Date(Date.now() + 15*86400000), status: 'critical', updatedAt: new Date() },
    { id: 'bs5', bloodGroup: 'O-', units: 8, bloodBankId: 'bb2', bloodBankName: 'City Hospital', city: 'Mumbai', batchNumber: 'BATCH-005', collectedDate: new Date(), expiryDate: new Date(Date.now() + 18*86400000), status: 'low', updatedAt: new Date() },
    { id: 'bs6', bloodGroup: 'A-', units: 22, bloodBankId: 'bb1', bloodBankName: 'Central Blood Bank', city: 'Delhi', batchNumber: 'BATCH-006', collectedDate: new Date(), expiryDate: new Date(Date.now() + 28*86400000), status: 'adequate', updatedAt: new Date() },
    { id: 'bs7', bloodGroup: 'B-', units: 3, bloodBankId: 'bb3', bloodBankName: 'Red Cross', city: 'Bangalore', batchNumber: 'BATCH-007', collectedDate: new Date(), expiryDate: new Date(Date.now() + 10*86400000), status: 'critical', updatedAt: new Date() },
    { id: 'bs8', bloodGroup: 'AB-', units: 60, bloodBankId: 'bb1', bloodBankName: 'Central Blood Bank', city: 'Mumbai', batchNumber: 'BATCH-008', collectedDate: new Date(), expiryDate: new Date(Date.now() + 35*86400000), status: 'surplus', updatedAt: new Date() },
  ];

  getAllStock(): Observable<BloodStock[]> {
    return of(this.mockStock);
  }

  getStockByBloodGroup(bloodGroup: BloodGroup): Observable<BloodStock[]> {
    return of(this.mockStock.filter(s => s.bloodGroup === bloodGroup));
  }

  getInventorySummary(): Observable<Record<BloodGroup, number>> {
    const summary: Record<string, number> = {};
    BLOOD_GROUPS.forEach(bg => summary[bg] = 0);
    this.mockStock.forEach(s => { summary[s.bloodGroup] = (summary[s.bloodGroup] || 0) + s.units; });
    return of(summary as Record<BloodGroup, number>);
  }

  getStockByCity(city: string): Observable<BloodStock[]> {
    return of(this.mockStock.filter(s => s.city === city));
  }

  async addStock(stock: Omit<BloodStock, 'id' | 'status' | 'updatedAt'>): Promise<void> {
    const entry: BloodStock = { ...stock, id: 'bs' + Date.now(), status: getStockStatus(stock.units), updatedAt: new Date() };
    this.mockStock.push(entry);
  }

  async updateUnits(stockId: string, units: number): Promise<void> {
    const stock = this.mockStock.find(s => s.id === stockId);
    if (stock) { stock.units = units; stock.status = getStockStatus(units); stock.updatedAt = new Date(); }
  }

  async removeStock(stockId: string): Promise<void> {
    this.mockStock = this.mockStock.filter(s => s.id !== stockId);
  }

  getAllBanks(): Observable<BloodBank[]> {
    return of([]);
  }
}
