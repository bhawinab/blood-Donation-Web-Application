import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import { User, UserRole } from '../models/user.model';

// ── Mock users database (persisted in localStorage) ─────────────────────────
const STORAGE_KEY = 'bloodlink_users';
const SESSION_KEY = 'bloodlink_session';

function getStoredUsers(): User[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch { return []; }
}
function saveUsers(users: User[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

// Seed default admin account if no users exist
function seedDefaults(): void {
  const users = getStoredUsers();
  if (!users.find(u => u.role === 'admin')) {
    const admin: User = {
      uid: 'admin-001',
      email: 'admin@bloodlink.com',
      displayName: 'Administrator',
      role: 'admin',
      phone: '9999999999',
      bloodGroup: 'O+',
      city: 'Mumbai',
      state: 'Maharashtra',
      address: 'BloodLink HQ',
      isVerified: true,
      isEligible: true,
      lastDonationDate: null,
      totalDonations: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    users.push(admin);
    saveUsers(users);
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private router = inject(Router);

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();

  constructor() {
    seedDefaults();
    // Restore session
    try {
      const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (session) {
        this.currentUserSubject.next(session);
      }
    } catch {}
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  get isLoggedIn(): boolean {
    return !!this.currentUserSubject.value;
  }

  get userRole(): UserRole | null {
    return this.currentUserSubject.value?.role ?? null;
  }

  isAdmin(): boolean     { return this.userRole === 'admin'; }
  isStaff(): boolean     { return this.userRole === 'staff'; }
  isDonor(): boolean     { return this.userRole === 'donor'; }
  isRecipient(): boolean { return this.userRole === 'recipient'; }
  isAdminOrStaff(): boolean { return this.isAdmin() || this.isStaff(); }

  // ── Login ────────────────────────────────────────────────────────────────────
  async login(email: string, password: string): Promise<void> {
    // For mock: password is 'password123' for all accounts, or same as email prefix
    const users = getStoredUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      throw { code: 'auth/user-not-found' };
    }
    // Mock password check — accept 'password123' or '123456' for dev
    if (password !== 'password123' && password !== '123456') {
      throw { code: 'auth/wrong-password' };
    }

    this.currentUserSubject.next(user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    this.redirectByRole(user.role);
  }

  // ── Register (public signup for donor/recipient) ──────────────────────────
  async register(
    email: string,
    password: string,
    userData: Partial<User>
  ): Promise<void> {
    const users = getStoredUsers();

    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      throw { message: 'An account with this email already exists.' };
    }

    const newUser: User = {
      uid: 'user-' + Date.now(),
      email,
      displayName: userData.displayName || '',
      role: userData.role || 'donor',
      phone: userData.phone || '',
      bloodGroup: userData.bloodGroup || 'O+',
      city: userData.city || '',
      state: userData.state || '',
      address: userData.address || '',
      isVerified: false,
      isEligible: true,
      lastDonationDate: null,
      totalDonations: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...userData
    } as User;

    users.push(newUser);
    saveUsers(users);

    this.currentUserSubject.next(newUser);
    localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
    this.redirectByRole(newUser.role);
  }

  // ── Create Staff Account (Admin only) ─────────────────────────────────────
  async createStaff(staffData: {
    displayName: string;
    email: string;
    phone: string;
    department: string;
  }): Promise<User> {
    if (!this.isAdmin()) throw new Error('Only admins can create staff.');

    const users = getStoredUsers();
    if (users.find(u => u.email.toLowerCase() === staffData.email.toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }

    const staff: User = {
      uid: 'staff-' + Date.now(),
      email: staffData.email,
      displayName: staffData.displayName,
      role: 'staff',
      phone: staffData.phone,
      bloodGroup: 'O+',
      city: '',
      state: '',
      address: '',
      isVerified: true,
      isEligible: true,
      lastDonationDate: null,
      totalDonations: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    users.push(staff);
    saveUsers(users);
    return staff;
  }

  // ── Get all staff members ──────────────────────────────────────────────────
  getStaffMembers(): User[] {
    return getStoredUsers().filter(u => u.role === 'staff');
  }

  // ── Get all users ──────────────────────────────────────────────────────────
  getAllUsers(): User[] {
    return getStoredUsers();
  }

  // ── Remove staff ──────────────────────────────────────────────────────────
  removeStaff(uid: string): void {
    let users = getStoredUsers();
    users = users.filter(u => u.uid !== uid);
    saveUsers(users);
  }

  // ── Logout ────────────────────────────────────────────────────────────────
  async logout(): Promise<void> {
    this.currentUserSubject.next(null);
    localStorage.removeItem(SESSION_KEY);
    this.router.navigate(['/auth/login']);
  }

  async resetPassword(email: string): Promise<void> {
    // Mock — just pretend it worked
    return;
  }

  async updateUserProfile(uid: string, data: Partial<User>): Promise<void> {
    const users = getStoredUsers();
    const idx = users.findIndex(u => u.uid === uid);
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...data, updatedAt: new Date() };
      saveUsers(users);
      if (this.currentUser?.uid === uid) {
        const updated = users[idx];
        this.currentUserSubject.next(updated);
        localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
      }
    }
  }

  private redirectByRole(role: UserRole): void {
    const routes: Record<UserRole, string> = {
      admin:     '/admin/dashboard',
      staff:     '/admin/patients',
      donor:     '/donor/profile',
      recipient: '/recipient/live-feed'
    };
    this.router.navigate([routes[role]]);
  }
}
