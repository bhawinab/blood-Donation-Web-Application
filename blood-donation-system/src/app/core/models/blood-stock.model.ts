import { BloodGroup } from './user.model';

export type StockStatus = 'critical' | 'low' | 'adequate' | 'surplus';

export interface BloodStock {
  id: string;
  bloodGroup: BloodGroup;
  units: number;
  expiryDate: Date;
  collectedDate: Date;
  bloodBankId: string;
  bloodBankName: string;
  city: string;
  status: StockStatus;          // Derived: critical<5, low<15, adequate<50, surplus>=50
  donorId?: string;
  batchNumber: string;
  notes?: string;
  updatedAt: Date;
}

export interface BloodBank {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  latitude: number;
  longitude: number;
  operatingHours: string;
  isActive: boolean;
}

export function getStockStatus(units: number): StockStatus {
  if (units < 5) return 'critical';
  if (units < 15) return 'low';
  if (units < 50) return 'adequate';
  return 'surplus';
}

export const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const COMPATIBLE_DONORS: Record<BloodGroup, BloodGroup[]> = {
  'A+':  ['A+', 'A-', 'O+', 'O-'],
  'A-':  ['A-', 'O-'],
  'B+':  ['B+', 'B-', 'O+', 'O-'],
  'B-':  ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  'AB-': ['A-', 'B-', 'AB-', 'O-'],
  'O+':  ['O+', 'O-'],
  'O-':  ['O-']
};
