import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-manage-staff',
  templateUrl: './manage-staff.component.html',
  styleUrls: ['./manage-staff.component.scss']
})
export class ManageStaffComponent implements OnInit {
  staffMembers: User[] = [];
  showAddForm = false;
  staffForm: FormGroup;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private notificationService: NotificationService
  ) {
    this.staffForm = this.fb.group({
      displayName: ['', [Validators.required, Validators.minLength(3)]],
      email:       ['', [Validators.required, Validators.email]],
      phone:       ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      department:  ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadStaff();
  }

  loadStaff(): void {
    this.staffMembers = this.authService.getStaffMembers();
  }

  toggleForm(): void {
    this.showAddForm = !this.showAddForm;
    if (!this.showAddForm) this.staffForm.reset();
  }

  async onSubmit(): Promise<void> {
    if (this.staffForm.invalid) return;
    this.isLoading = true;
    try {
      await this.authService.createStaff(this.staffForm.value);
      this.notificationService.showSuccess('Staff member appointed successfully!');
      this.staffForm.reset();
      this.showAddForm = false;
      this.loadStaff();
    } catch (err: any) {
      this.notificationService.showError(err.message || 'Failed to create staff.');
    } finally {
      this.isLoading = false;
    }
  }

  removeStaff(staff: User): void {
    if (confirm(`Remove ${staff.displayName} from staff?`)) {
      this.authService.removeStaff(staff.uid);
      this.notificationService.showWarning(`${staff.displayName} has been removed.`);
      this.loadStaff();
    }
  }

  departments = ['Emergency', 'Blood Bank', 'ICU', 'General Ward', 'Lab', 'Reception'];
}
