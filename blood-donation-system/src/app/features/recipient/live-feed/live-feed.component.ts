import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Observable, Subject, combineLatest, BehaviorSubject } from 'rxjs';
import {
  takeUntil, map, debounceTime, distinctUntilChanged,
  startWith, switchMap, tap
} from 'rxjs/operators';
import { BloodRequestService } from '../../../core/services/blood-request.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BloodRequest, RequestUrgency } from '../../../core/models/blood-request.model';
import { BloodGroup } from '../../../core/models/user.model';
import { BLOOD_GROUPS } from '../../../core/models/blood-stock.model';

@Component({
  selector: 'app-live-feed',
  templateUrl: './live-feed.component.html',
  styleUrls: ['./live-feed.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LiveFeedComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Form for filtering
  filterForm: FormGroup;

  // All live requests stream
  allRequests$!: Observable<BloodRequest[]>;

  // Filtered requests stream
  filteredRequests$!: Observable<BloodRequest[]>;

  // Track new requests for "NEW" badge animation
  private previousCount = 0;
  newRequestIds = new Set<string>();

  // Stats
  totalOpen = 0;
  criticalCount = 0;
  respondedToday = 0;

  bloodGroups = BLOOD_GROUPS;
  today = new Date();
  urgencies = ['all', 'critical', 'urgent', 'normal'];
  isLoading = true;

  constructor(
    private fb: FormBuilder,
    private requestService: BloodRequestService,
    public authService: AuthService,
    private notificationService: NotificationService
  ) {
    this.filterForm = this.fb.group({
      bloodGroup: [''],
      urgency:    ['all'],
      city:       [''],
      searchTerm: ['']
    });
  }

  ngOnInit(): void {
    // Get real-time stream
    this.allRequests$ = this.requestService.getLiveRequests().pipe(
      tap(requests => {
        this.isLoading = false;
        this.totalOpen = requests.length;
        this.criticalCount = requests.filter(r => r.urgency === 'critical').length;

        // Detect newly added requests since last emission
        if (this.previousCount > 0 && requests.length > this.previousCount) {
          const newOnes = requests.slice(0, requests.length - this.previousCount);
          newOnes.forEach(r => {
            this.newRequestIds.add(r.id);
            setTimeout(() => this.newRequestIds.delete(r.id), 5000);
          });
          this.notificationService.showInfo(`🩸 ${newOnes.length} new blood request(s) posted!`);
        }
        this.previousCount = requests.length;
      }),
      takeUntil(this.destroy$)
    );

    // Combine requests with filter form values reactively
    this.filteredRequests$ = combineLatest([
      this.allRequests$,
      this.filterForm.valueChanges.pipe(
        debounceTime(300),
        distinctUntilChanged(),
        startWith(this.filterForm.value)
      )
    ]).pipe(
      map(([requests, filters]) => this.applyFilters(requests, filters)),
      takeUntil(this.destroy$)
    );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private applyFilters(requests: BloodRequest[], filters: any): BloodRequest[] {
    return requests
      .filter(r => {
        const matchBG      = !filters.bloodGroup || r.bloodGroup === filters.bloodGroup;
        const matchUrgency = filters.urgency === 'all' || r.urgency === filters.urgency;
        const matchCity    = !filters.city || r.city.toLowerCase().includes(filters.city.toLowerCase());
        const matchSearch  = !filters.searchTerm ||
          r.hospitalName.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
          r.city.toLowerCase().includes(filters.searchTerm.toLowerCase());
        return matchBG && matchUrgency && matchCity && matchSearch;
      })
      .sort((a, b) => {
        // Sort: critical first, then by date
        const urgencyRank: Record<RequestUrgency, number> = { critical: 0, urgent: 1, normal: 2 };
        const urgencyDiff = urgencyRank[a.urgency] - urgencyRank[b.urgency];
        if (urgencyDiff !== 0) return urgencyDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }

  clearFilters(): void {
    this.filterForm.reset({ bloodGroup: '', urgency: 'all', city: '', searchTerm: '' });
  }

  async respondToRequest(request: BloodRequest): Promise<void> {
    const user = this.authService.currentUser;
    if (!user) return;
    try {
      await this.requestService.respondToRequest(request.id, user.uid);
      this.notificationService.showSuccess('Response sent! The hospital will contact you shortly.');
    } catch {
      this.notificationService.showError('Failed to respond. Please try again.');
    }
  }

  isNew(requestId: string): boolean {
    return this.newRequestIds.has(requestId);
  }

  urgencyIcon(urgency: RequestUrgency): string {
    return { critical: 'emergency', urgent: 'warning', normal: 'info' }[urgency];
  }

  trackById(_: number, item: BloodRequest): string {
    return item.id;
  }
}
