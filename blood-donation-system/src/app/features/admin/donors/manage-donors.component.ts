import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { Subject, combineLatest } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, startWith } from 'rxjs/operators';
import { DonorService } from '../../../core/services/donor.service';
import { NotificationService } from '../../../core/services/notification.service';
import { User } from '../../../core/models/user.model';
import { BLOOD_GROUPS } from '../../../core/models/blood-stock.model';

@Component({
  selector: 'app-manage-donors',
  templateUrl: './manage-donors.component.html',
  styleUrls: ['./manage-donors.component.scss']
})
export class ManageDonorsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  displayedColumns = ['displayName', 'bloodGroup', 'city', 'totalDonations', 'isVerified', 'isEligible', 'actions'];
  dataSource = new MatTableDataSource<User>();
  totalCount = 0;

  // Filter controls
  searchCtrl          = new FormControl('');
  bloodGroupFilterCtrl = new FormControl('');
  statusFilterCtrl     = new FormControl('');
  bloodGroups = BLOOD_GROUPS;

  private allDonors: User[] = [];

  constructor(
    private donorService: DonorService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.donorService.getAllDonors().pipe(takeUntil(this.destroy$)).subscribe(donors => {
      this.allDonors = donors;
      this.dataSource.data = donors;
      this.totalCount = donors.length;
      setTimeout(() => { this.dataSource.paginator = this.paginator; this.dataSource.sort = this.sort; });
    });

    // Reactive filtering with debounce
    combineLatest([
      this.searchCtrl.valueChanges.pipe(startWith(''), debounceTime(400), distinctUntilChanged()),
      this.bloodGroupFilterCtrl.valueChanges.pipe(startWith('')),
      this.statusFilterCtrl.valueChanges.pipe(startWith(''))
    ]).pipe(
      takeUntil(this.destroy$)
    ).subscribe(([query, bloodGroup, status]) => {
      this.applyFilters(query ?? '', bloodGroup ?? '', status ?? '');
    });
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  private applyFilters(query: string, bloodGroup: string, status: string): void {
    let filtered = [...this.allDonors];

    if (query.trim()) {
      const q = query.toLowerCase();
      filtered = filtered.filter(d =>
        d.displayName.toLowerCase().includes(q) ||
        d.email.toLowerCase().includes(q) ||
        d.bloodGroup.toLowerCase().includes(q) ||
        (d.city || '').toLowerCase().includes(q)
      );
    }
    if (bloodGroup) filtered = filtered.filter(d => d.bloodGroup === bloodGroup);
    if (status === 'verified')   filtered = filtered.filter(d => d.isVerified);
    if (status === 'pending')    filtered = filtered.filter(d => !d.isVerified);
    if (status === 'eligible')   filtered = filtered.filter(d => d.isEligible);
    if (status === 'on-hold')    filtered = filtered.filter(d => !d.isEligible);

    this.dataSource.data = filtered;
    this.totalCount = filtered.length;
  }

  clearFilters(): void {
    this.searchCtrl.setValue('');
    this.bloodGroupFilterCtrl.setValue('');
    this.statusFilterCtrl.setValue('');
  }

  async verifyDonor(uid: string, name: string): Promise<void> {
    await this.donorService.verifyDonor(uid);
    this.notificationService.showSuccess(`${name} has been verified!`);
  }
}
