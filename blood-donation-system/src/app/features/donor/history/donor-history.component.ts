import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Observable, Subject, takeUntil } from 'rxjs';
import { DonorService } from '../../../core/services/donor.service';
import { AuthService } from '../../../core/services/auth.service';
import { DonationHistory } from '../../../core/models/blood-request.model';

@Component({
  selector: 'app-donor-history',
  template: `
<div class="history-page">
  <div class="container">
    <div class="page-header">
      <h1>Donation History</h1>
      <p>Your complete record of blood donations and impact</p>
    </div>

    <div class="impact-banner">
      <div class="impact-item">
        <mat-icon>favorite</mat-icon>
        <span class="val">{{ user?.totalDonations || 0 }}</span>
        <span class="lbl">Total Donations</span>
      </div>
      <div class="impact-item">
        <mat-icon>people</mat-icon>
        <span class="val">{{ (user?.totalDonations || 0) * 3 }}</span>
        <span class="lbl">Lives Potentially Saved</span>
      </div>
      <div class="impact-item">
        <mat-icon>water_drop</mat-icon>
        <span class="val">{{ (user?.totalDonations || 0) * 450 }}ml</span>
        <span class="lbl">Blood Donated</span>
      </div>
    </div>

    <div class="history-list">
      <ng-container *ngIf="history$ | async as history">
        <div class="empty-state" *ngIf="history.length === 0">
          <mat-icon>volunteer_activism</mat-icon>
          <h3>No donations yet</h3>
          <p>Your donation history will appear here once you donate.</p>
          <a mat-raised-button color="primary" routerLink="/recipient/live-feed">View Live Requests</a>
        </div>

        <div class="history-card" *ngFor="let h of history" [id]="'hist-' + h.id">
          <div class="hist-date">
            <span class="day">{{ getDate(h.donationDate) | date:'d' }}</span>
            <span class="mon">{{ getDate(h.donationDate) | date:'MMM' }}</span>
            <span class="yr">{{ getDate(h.donationDate) | date:'y' }}</span>
          </div>
          <div class="hist-icon"><mat-icon>water_drop</mat-icon></div>
          <div class="hist-info">
            <strong>{{ h.bloodBankName || 'Blood Bank' }}</strong>
            <small>{{ h.unitsGiven }} unit(s) donated</small>
            <p *ngIf="h.notes" class="hist-notes">{{ h.notes }}</p>
          </div>
          <div class="hist-badge"><span class="blood-badge">{{ user?.bloodGroup }}</span></div>
          <a *ngIf="h.certificateUrl" [href]="h.certificateUrl" target="_blank"
             mat-icon-button matTooltip="Download Certificate">
            <mat-icon>download</mat-icon>
          </a>
        </div>
      </ng-container>
    </div>
  </div>
</div>`,
  styles: [`
    .history-page { padding: var(--spacing-lg) 0 var(--spacing-2xl); }
    .impact-banner {
      display: flex; gap: var(--spacing-lg); flex-wrap: wrap;
      background: linear-gradient(135deg, rgba(231,76,60,0.08), rgba(142,0,0,0.08));
      border: 1px solid rgba(231,76,60,0.2); border-radius: var(--radius-lg);
      padding: var(--spacing-xl); margin-bottom: var(--spacing-xl);
    }
    .impact-item {
      display: flex; flex-direction: column; align-items: center; gap: 4px; flex: 1; text-align: center;
      mat-icon { color: var(--color-primary); font-size: 28px; width: 28px; height: 28px; }
      .val { font-family: var(--font-heading); font-size: 2rem; font-weight: 800; color: var(--color-text); }
      .lbl { font-size: 0.78rem; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.06em; }
    }
    .history-list { display: flex; flex-direction: column; gap: var(--spacing-md); }
    .history-card {
      display: flex; align-items: center; gap: var(--spacing-lg);
      background: var(--color-surface); border: 1px solid var(--color-border);
      border-radius: var(--radius-lg); padding: var(--spacing-md) var(--spacing-lg);
      transition: all 0.2s; animation: fade-in-up 0.3s ease forwards;
      &:hover { border-color: rgba(231,76,60,0.2); transform: translateX(4px); }
    }
    .hist-date {
      display: flex; flex-direction: column; align-items: center; min-width: 44px; text-align: center;
      .day { font-family: var(--font-heading); font-size: 1.5rem; font-weight: 800; color: var(--color-primary); line-height: 1; }
      .mon { font-size: 0.75rem; color: var(--color-text-muted); text-transform: uppercase; }
      .yr  { font-size: 0.7rem; color: var(--color-text-subtle); }
    }
    .hist-icon {
      width: 44px; height: 44px; border-radius: 50%; flex-shrink: 0;
      background: var(--color-primary-pale); display: flex; align-items: center; justify-content: center;
      mat-icon { color: var(--color-primary); }
    }
    .hist-info { flex: 1; strong { display: block; } small { color: var(--color-text-muted); font-size: 0.82rem; } }
    .hist-notes { font-size: 0.8rem; color: var(--color-text-muted); margin-top: 4px; }
    .hist-badge { flex-shrink: 0; }
    .empty-state {
      display: flex; flex-direction: column; align-items: center; gap: 1rem;
      padding: 4rem; text-align: center; color: var(--color-text-muted);
      mat-icon { font-size: 64px; width: 64px; height: 64px; opacity: 0.3; }
      h3 { color: var(--color-text); }
    }
  `]
})
export class DonorHistoryComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private donorSvc = inject(DonorService);
  private authSvc  = inject(AuthService);

  history$!: Observable<DonationHistory[]>;
  user = this.authSvc.currentUser;

  ngOnInit(): void {
    this.history$ = this.donorSvc.getDonorHistory(this.user!.uid).pipe(takeUntil(this.destroy$));
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  /** Handle both Firestore Timestamp and plain Date */
  getDate(d: any): Date {
    return d?.toDate ? d.toDate() : new Date(d);
  }
}
