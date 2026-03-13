import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Observable, Subject, takeUntil } from 'rxjs';
import { SearchService, DonorSearchFilters } from '../../../core/services/search.service';
import { NotificationService } from '../../../core/services/notification.service';
import { User, BloodGroup } from '../../../core/models/user.model';
import { BLOOD_GROUPS, COMPATIBLE_DONORS } from '../../../core/models/blood-stock.model';

@Component({
  selector: 'app-find-donors',
  templateUrl: './find-donors.component.html',
  styleUrls: ['./find-donors.component.scss']
})
export class FindDonorsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  cityControl   = new FormControl('');
  donors$!: Observable<User[]>;
  bloodGroups   = BLOOD_GROUPS;
  isLoading     = false;
  selectedGroup: BloodGroup | '' = '';
  eligibleOnly  = false;
  contactedDonors = new Set<string>();

  constructor(
    private searchService: SearchService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.search();
    this.donors$ = this.searchService.createReactiveSearch(
      this.cityControl,
      this.selectedGroup as BloodGroup
    ).pipe(takeUntil(this.destroy$));
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  search(): void {
    this.isLoading = true;
    const filters: DonorSearchFilters = {
      bloodGroup:   this.selectedGroup || undefined,
      city:         this.cityControl.value || undefined,
      eligibleOnly: this.eligibleOnly
    };
    this.donors$ = this.searchService.searchDonors(filters);
    setTimeout(() => this.isLoading = false, 500);
  }

  async contactDonor(donor: User): Promise<void> {
    await this.notificationService.notifyDonor(donor.email,
      `Urgent blood request for ${this.selectedGroup || 'your blood group'}`);
    this.contactedDonors.add(donor.uid);
    this.notificationService.showSuccess(`Notification sent to ${donor.displayName}!`);
  }

  isContacted(uid: string): boolean { return this.contactedDonors.has(uid); }
  isAvailable(donor: User): boolean { return !!(donor as any).availableForEmergency; }
  trackByUid(_: number, donor: User): string { return donor.uid; }
}
