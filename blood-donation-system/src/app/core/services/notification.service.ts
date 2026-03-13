import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject, Observable } from 'rxjs';

export interface AppNotification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  timestamp: Date;
  read: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private notificationsSubject = new BehaviorSubject<AppNotification[]>([]);
  notifications$: Observable<AppNotification[]> = this.notificationsSubject.asObservable();

  constructor(private snackBar: MatSnackBar) {}

  /** Show a snackbar toast */
  showSuccess(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 4000,
      panelClass: ['snack-success'],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
    this.addToFeed(message, 'success');
  }

  showError(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 6000,
      panelClass: ['snack-error'],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
    this.addToFeed(message, 'error');
  }

  showWarning(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      panelClass: ['snack-warning'],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
    this.addToFeed(message, 'warning');
  }

  showInfo(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      panelClass: ['snack-info'],
      horizontalPosition: 'end',
      verticalPosition: 'top'
    });
  }

  /** Trigger email notification to a donor (calls a Cloud Function) */
  async notifyDonor(donorEmail: string, requestDetails: string): Promise<void> {
    // In production, call a Firebase Cloud Function endpoint
    console.log(`Notifying ${donorEmail}: ${requestDetails}`);
    this.showInfo(`Notification sent to matching donors!`);
  }

  get unreadCount(): number {
    return this.notificationsSubject.value.filter(n => !n.read).length;
  }

  markAllRead(): void {
    const updated = this.notificationsSubject.value.map(n => ({ ...n, read: true }));
    this.notificationsSubject.next(updated);
  }

  private addToFeed(message: string, type: AppNotification['type']): void {
    const notif: AppNotification = {
      id: Date.now().toString(),
      message,
      type,
      timestamp: new Date(),
      read: false
    };
    const current = this.notificationsSubject.value;
    this.notificationsSubject.next([notif, ...current].slice(0, 50));
  }
}
