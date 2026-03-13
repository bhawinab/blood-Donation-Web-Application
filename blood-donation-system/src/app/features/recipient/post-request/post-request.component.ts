import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { BloodRequestService } from '../../../core/services/blood-request.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BLOOD_GROUPS, COMPATIBLE_DONORS } from '../../../core/models/blood-stock.model';
import { BloodGroup } from '../../../core/models/user.model';
import { RequestUrgency } from '../../../core/models/blood-request.model';

@Component({
  selector: 'app-post-request',
  templateUrl: './post-request.component.html',
  styleUrls: ['./post-request.component.scss']
})
export class PostRequestComponent implements OnInit {
  requestForm!: FormGroup;
  isLoading = false;
  isSubmitted = false;
  submittedRequestId = '';
  bloodGroups = BLOOD_GROUPS;
  today = new Date();
  minDate = new Date();

  urgencyOptions: { value: RequestUrgency; label: string; icon: string; color: string; desc: string }[] = [
    { value: 'critical', label: 'Critical',  icon: 'emergency',  color: '#e74c3c', desc: 'Life-threatening — need within hours' },
    { value: 'urgent',   label: 'Urgent',    icon: 'warning',    color: '#e67e22', desc: 'Needed within 24–48 hours' },
    { value: 'normal',   label: 'Normal',    icon: 'info',       color: '#27ae60', desc: 'Planned procedure — within days' }
  ];

  indianStates = [
    'Andhra Pradesh','Delhi','Gujarat','Haryana','Karnataka',
    'Kerala','Madhya Pradesh','Maharashtra','Punjab',
    'Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh','West Bengal'
  ];

  constructor(
    private fb: FormBuilder,
    private requestService: BloodRequestService,
    public authService: AuthService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const user = this.authService.currentUser;
    this.requestForm = this.fb.group({
      hospitalName:    [user?.role === 'recipient' ? (user as any).hospitalName || '' : '', Validators.required],
      recipientName:   [user?.displayName || '', Validators.required],
      recipientPhone:  [user?.phone || '', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      bloodGroup:      ['', Validators.required],
      unitsRequired:   [1, [Validators.required, Validators.min(1), Validators.max(20)]],
      urgency:         ['urgent', Validators.required],
      city:            [user?.city || '', Validators.required],
      state:           [user?.state || '', Validators.required],
      address:         [user?.address || '', Validators.required],
      requiredBy:      ['', Validators.required],
      notes:           ['']
    });
  }

  setUrgency(value: RequestUrgency): void {
    this.requestForm.patchValue({ urgency: value });
  }

  async onSubmit(): Promise<void> {
    if (this.requestForm.invalid) { this.requestForm.markAllAsTouched(); return; }
    this.isLoading = true;
    try {
      const user = this.authService.currentUser!;
      const formVal = this.requestForm.value;
      const id = await this.requestService.createRequest({
        ...formVal,
        recipientId: user.uid,
        requiredBy: new Date(formVal.requiredBy),
        respondedDonors: []
      });
      this.submittedRequestId = id;
      this.isSubmitted = true;
      this.notificationService.showSuccess('Blood request posted successfully! Donors will be notified.');
    } catch (err: any) {
      this.notificationService.showError('Failed to post request: ' + err.message);
    } finally {
      this.isLoading = false;
    }
  }

  goToFeed(): void { this.router.navigate(['/recipient/live-feed']); }
  postAnother(): void { this.isSubmitted = false; this.requestForm.reset(); this.ngOnInit(); }

  getCompatible(bg: string): BloodGroup[] {
    return COMPATIBLE_DONORS[bg as BloodGroup] || [];
  }
}
