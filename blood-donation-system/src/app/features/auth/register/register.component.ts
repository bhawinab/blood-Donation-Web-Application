import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BLOOD_GROUPS } from '../../../core/models/blood-stock.model';
import { UserRole } from '../../../core/models/user.model';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  registerForm: FormGroup;
  isLoading = false;
  hidePassword = true;
  bloodGroups = BLOOD_GROUPS;
  currentStep = 1;
  totalSteps = 2;

  roles: { value: UserRole; label: string; icon: string; desc: string }[] = [
    { value: 'donor',     label: 'Donor',     icon: 'volunteer_activism', desc: 'Donate blood and save lives' },
    { value: 'recipient', label: 'Hospital / Recipient', icon: 'local_hospital', desc: 'Post urgent blood requests' }
  ];

  indianStates = [
    'Andhra Pradesh','Delhi','Gujarat','Haryana','Karnataka',
    'Kerala','Madhya Pradesh','Maharashtra','Punjab',
    'Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh','West Bengal'
  ];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private notificationService: NotificationService
  ) {
    this.registerForm = this.fb.group({
      role:         ['donor', Validators.required],
      displayName:  ['', [Validators.required, Validators.minLength(3)]],
      email:        ['', [Validators.required, Validators.email]],
      phone:        ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      bloodGroup:   ['', Validators.required],
      city:         ['', Validators.required],
      state:        ['', Validators.required],
      address:      ['', Validators.required],
      password:     ['', [Validators.required, Validators.minLength(8)]],
      confirmPass:  ['', Validators.required]
    }, { validators: this.passwordMatch });
  }

  passwordMatch(form: FormGroup) {
    return form.get('password')?.value === form.get('confirmPass')?.value
      ? null : { mismatch: true };
  }

  selectRole(role: UserRole): void {
    this.registerForm.patchValue({ role });
  }

  nextStep(): void { if (this.currentStep < this.totalSteps) this.currentStep++; }
  prevStep(): void { if (this.currentStep > 1) this.currentStep--; }

  async onSubmit(): Promise<void> {
    if (this.registerForm.invalid) return;
    this.isLoading = true;
    try {
      const { email, password, ...rest } = this.registerForm.value;
      await this.authService.register(email, password, rest);
      this.notificationService.showSuccess('Account created! Welcome to BloodLink 🩸');
    } catch (err: any) {
      this.notificationService.showError(err.message || 'Registration failed.');
    } finally {
      this.isLoading = false;
    }
  }
}
