export type PatientStatus = 'admitted' | 'discharged' | 'critical' | 'stable' | 'pending';

export interface Patient {
  id: string;
  name: string;
  age: number;
  bloodGroup: string;
  contact: string;
  email: string;
  wardNo: string;
  admittedDate: Date;
  status: PatientStatus;
  attendingDoctor: string;
  // Sensitive — only shown after audit-logged access
  address?: string;
  healthHistory?: string;
  emergencyContact?: string;
}

export interface PatientFilter {
  query?: string;
  bloodGroup?: string;
  status?: PatientStatus;
  page: number;
  pageSize: number;
  sortField: string;
  sortDir: 'asc' | 'desc';
}

export interface PatientPage {
  data: Patient[];
  total: number;
}
