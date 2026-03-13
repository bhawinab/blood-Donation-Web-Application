import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Patient, PatientStatus } from '../../../core/models/patient.model';
import { BLOOD_GROUPS } from '../../../core/models/blood-stock.model';

const PATIENT_STORAGE_KEY = 'bloodlink_patients';

function getStoredPatients(): Patient[] {
  try { return JSON.parse(localStorage.getItem(PATIENT_STORAGE_KEY) || '[]'); } catch { return []; }
}
function savePatients(patients: Patient[]): void {
  localStorage.setItem(PATIENT_STORAGE_KEY, JSON.stringify(patients));
}

@Component({
  selector: 'app-register-patient',
  templateUrl: './register-patient.component.html',
  styleUrls: ['./register-patient.component.scss']
})
export class RegisterPatientComponent implements OnInit {
  patientForm: FormGroup;
  isLoading = false;
  recentPatients: Patient[] = [];
  bloodGroups = BLOOD_GROUPS;
  statuses: PatientStatus[] = ['admitted', 'stable', 'critical', 'pending'];
  showSuccess = false;
  lastRegisteredName = '';

  doctors = ['Dr. Sharma', 'Dr. Kapoor', 'Dr. Reddy', 'Dr. Thomas', 'Dr. Gupta', 'Dr. Verma'];
  wards = ['W-01','W-02','W-03','W-04','W-05','W-06','W-07','W-08','W-09','W-10','W-11','W-12','W-13','W-14','W-15','ICU'];

  constructor(
    private fb: FormBuilder,
    public authService: AuthService,
    private notificationService: NotificationService
  ) {
    this.patientForm = this.fb.group({
      name:            ['', [Validators.required, Validators.minLength(3)]],
      age:             ['', [Validators.required, Validators.min(0), Validators.max(120)]],
      bloodGroup:      ['', Validators.required],
      contact:         ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      email:           ['', [Validators.required, Validators.email]],
      wardNo:          ['', Validators.required],
      status:          ['admitted', Validators.required],
      attendingDoctor: ['', Validators.required],
      address:         [''],
      healthHistory:   [''],
      emergencyContact:['']
    });
  }

  ngOnInit(): void {
    this.loadRecent();
  }

  loadRecent(): void {
    this.recentPatients = getStoredPatients().slice(-5).reverse();
  }

  async onSubmit(): Promise<void> {
    if (this.patientForm.invalid) return;
    this.isLoading = true;

    try {
      const formData = this.patientForm.value;
      const patients = getStoredPatients();

      const newPatient: Patient = {
        id: 'PAT-' + String(patients.length + 1).padStart(4, '0'),
        name: formData.name,
        age: +formData.age,
        bloodGroup: formData.bloodGroup,
        contact: formData.contact,
        email: formData.email,
        wardNo: formData.wardNo,
        admittedDate: new Date(),
        status: formData.status,
        attendingDoctor: formData.attendingDoctor,
        address: formData.address || '',
        healthHistory: formData.healthHistory || '',
        emergencyContact: formData.emergencyContact || ''
      };

      patients.push(newPatient);
      savePatients(patients);

      this.lastRegisteredName = newPatient.name;
      this.showSuccess = true;
      this.notificationService.showSuccess(`Patient ${newPatient.name} registered successfully!`);
      this.patientForm.reset({ status: 'admitted' });
      this.loadRecent();

      // Auto-hide success after 4s
      setTimeout(() => this.showSuccess = false, 4000);
    } catch (err: any) {
      this.notificationService.showError(err.message || 'Failed to register patient.');
    } finally {
      this.isLoading = false;
    }
  }
}
