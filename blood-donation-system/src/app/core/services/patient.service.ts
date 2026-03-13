import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { Patient, PatientFilter, PatientPage } from '../models/patient.model';

const PATIENT_STORAGE_KEY = 'bloodlink_patients';

function getStoredPatients(): Patient[] {
  try { return JSON.parse(localStorage.getItem(PATIENT_STORAGE_KEY) || '[]'); } catch { return []; }
}

@Injectable({ providedIn: 'root' })
export class PatientService {
  private auth = inject(AuthService);

  /** Fetch paginated + filtered patients (from localStorage + mock). */
  async getPatients(f: PatientFilter): Promise<PatientPage> {
    let data = [...getStoredPatients(), ...MOCK_PATIENTS.map((p, i) => ({
      ...p,
      id: `PAT-${String(i + 1).padStart(4, '0')}`
    }))];

    // Filter
    if (f.bloodGroup) data = data.filter(p => p.bloodGroup === f.bloodGroup);
    if (f.status)     data = data.filter(p => p.status === f.status);
    if (f.query?.trim()) {
      const q = f.query.trim().toLowerCase();
      data = data.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.bloodGroup.toLowerCase().includes(q)
      );
    }

    return {
      data:  data.slice(f.page * f.pageSize, (f.page + 1) * f.pageSize),
      total: data.length
    };
  }

  /** Fetch full sensitive details + log access. */
  async getSensitiveDetails(patientId: string): Promise<Patient | null> {
    const staff = this.auth.currentUser;
    if (!staff) return null;
    console.warn(`[AUDIT] Staff '${staff.displayName}' accessed sensitive data for Patient ${patientId}`);
    const all = [...getStoredPatients(), ...MOCK_PATIENTS.map((p, i) => ({ ...p, id: `PAT-${String(i + 1).padStart(4, '0')}` }))];
    return all.find(p => p.id === patientId) || null;
  }
}

// ─── Mock data for local dev ────────────────────────────────────────────────────
export const MOCK_PATIENTS: Omit<Patient, 'id'>[] = [
  { name:'Arjun Mehta',    age:34, bloodGroup:'A+', contact:'9876543210', email:'arjun@email.com', wardNo:'W-14', admittedDate:new Date(), status:'admitted',   attendingDoctor:'Dr. Sharma',  address:'12 MG Road, Mumbai',  healthHistory:'Hypertension',     emergencyContact:'9876000001' },
  { name:'Priya Nair',     age:27, bloodGroup:'O-', contact:'9123456780', email:'priya@email.com', wardNo:'ICU',  admittedDate:new Date(), status:'critical',   attendingDoctor:'Dr. Kapoor',  address:'45 Lake View, Pune',   healthHistory:'Accident trauma',  emergencyContact:'9123000002' },
  { name:'Rahul Singh',    age:45, bloodGroup:'B+', contact:'9988776655', email:'rahul@email.com', wardNo:'W-02', admittedDate:new Date(), status:'stable',     attendingDoctor:'Dr. Reddy',   address:'78 Anna Salai, Chennai',healthHistory:'Diabetes Type 2',  emergencyContact:'9988000003' },
  { name:'Sneha Iyer',     age:22, bloodGroup:'AB+',contact:'9871234567', email:'sneha@email.com', wardNo:'W-07', admittedDate:new Date(), status:'discharged', attendingDoctor:'Dr. Thomas',  address:'3 Park St, Kolkata',   healthHistory:'Appendectomy',     emergencyContact:'9871000004' },
  { name:'Vikram Patel',   age:58, bloodGroup:'O+', contact:'9662233445', email:'vikram@email.com',wardNo:'W-09', admittedDate:new Date(), status:'pending',    attendingDoctor:'Dr. Gupta',   address:'22 SG Highway, Ahmedabad',healthHistory:'Heart disease', emergencyContact:'9662000005' },
  { name:'Meena Kumari',   age:40, bloodGroup:'A-', contact:'9345678901', email:'meena@email.com', wardNo:'W-11', admittedDate:new Date(), status:'admitted',   attendingDoctor:'Dr. Sharma',  address:'56 Civil Lines, Delhi', healthHistory:'Anaemia severe',  emergencyContact:'9345000006' },
  { name:'Karan Walia',    age:31, bloodGroup:'B-', contact:'9512345678', email:'karan@email.com', wardNo:'W-03', admittedDate:new Date(), status:'stable',     attendingDoctor:'Dr. Kapoor',  address:'9 BKC, Mumbai',         healthHistory:'Blood disorder',  emergencyContact:'9512000007' },
  { name:'Divya Menon',    age:19, bloodGroup:'AB-',contact:'9234567890', email:'divya@email.com', wardNo:'W-15', admittedDate:new Date(), status:'admitted',   attendingDoctor:'Dr. Reddy',   address:'77 Jubilee Hills, Hyd', healthHistory:'Thalassemia',     emergencyContact:'9234000008' },
];
