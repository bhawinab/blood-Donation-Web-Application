export type UserRole = 'donor' | 'recipient' | 'admin' | 'staff';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  phone: string;
  bloodGroup: BloodGroup;
  city: string;
  state: string;
  address: string;
  location?: GeoPoint;
  profilePhotoUrl?: string;
  isVerified: boolean;
  isEligible: boolean;           // Admin-verified flag
  lastDonationDate?: Date | null;
  totalDonations: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DonorProfile extends User {
  role: 'donor';
  medicalHistory?: string;
  emergencyContact?: string;
  availableForEmergency: boolean;
}

export interface RecipientProfile extends User {
  role: 'recipient';
  hospitalName?: string;
  hospitalLicense?: string;
}

export interface AdminProfile extends User {
  role: 'admin';
  adminLevel: 'super' | 'regional';
}

export interface StaffProfile extends User {
  role: 'staff';
  department?: string;
  appointedBy?: string;
  appointedDate?: Date;
}
