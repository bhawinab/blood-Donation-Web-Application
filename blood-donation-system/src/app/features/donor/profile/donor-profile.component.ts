import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DonorService } from '../../../core/services/donor.service';
import { NotificationService } from '../../../core/services/notification.service';
import { User } from '../../../core/models/user.model';
import { DonorEligibility } from '../../../core/models/blood-request.model';
import { BLOOD_GROUPS } from '../../../core/models/blood-stock.model';

@Component({
  selector: 'app-donor-profile',
  templateUrl: './donor-profile.component.html',
  styleUrls: ['./donor-profile.component.scss']
})
export class DonorProfileComponent implements OnInit {
  user!: User;
  eligibility!: DonorEligibility;
  profileForm!: FormGroup;
  isEditing = false;
  isSaving = false;
  bloodGroups = BLOOD_GROUPS;

  indianStates = [
    'Andhra Pradesh','Delhi','Gujarat','Haryana','Karnataka',
    'Kerala','Madhya Pradesh','Maharashtra','Punjab',
    'Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh','West Bengal'
  ];

  constructor(
    private authService: AuthService,
    private donorService: DonorService,
    private notificationService: NotificationService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.user = this.authService.currentUser!;
    this.eligibility = this.donorService.checkEligibility(
      this.user.lastDonationDate ? new Date(this.user.lastDonationDate as any) : null
    );

    this.profileForm = this.fb.group({
      displayName: [this.user.displayName, [Validators.required, Validators.minLength(3)]],
      phone:       [this.user.phone, [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      bloodGroup:  [this.user.bloodGroup, Validators.required],
      city:        [this.user.city, Validators.required],
      state:       [this.user.state, Validators.required],
      address:     [this.user.address],
      availableForEmergency: [(this.user as any).availableForEmergency ?? true]
    });
  }

  get eligibilityPercent(): number {
    if (!this.eligibility.lastDonationDate) return 100;
    const daysPassed = 90 - this.eligibility.daysRemaining;
    return Math.min(100, Math.round((daysPassed / 90) * 100));
  }

  async saveProfile(): Promise<void> {
    if (this.profileForm.invalid) return;
    this.isSaving = true;
    try {
      await this.authService.updateUserProfile(this.user.uid, this.profileForm.value);
      this.user = { ...this.user, ...this.profileForm.value };
      this.notificationService.showSuccess('Profile updated successfully!');
      this.isEditing = false;
    } catch {
      this.notificationService.showError('Failed to update profile.');
    } finally {
      this.isSaving = false;
    }
  }

  cancelEdit(): void {
    this.isEditing = false;
    this.profileForm.patchValue(this.user);
  }
}
