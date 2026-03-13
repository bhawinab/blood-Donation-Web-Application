import {
  Component, OnInit, OnDestroy, ViewChild, AfterViewInit
} from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { MatDialog } from '@angular/material/dialog';
import {
  Subject, combineLatest, BehaviorSubject,
  debounceTime, distinctUntilChanged, takeUntil, switchMap, from, startWith
} from 'rxjs';
import { PatientService, MOCK_PATIENTS } from '../../../core/services/patient.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { Patient, PatientFilter, PatientStatus } from '../../../core/models/patient.model';
import { BLOOD_GROUPS } from '../../../core/models/blood-stock.model';

@Component({
  selector: 'app-patient-search',
  templateUrl: './patient-search.component.html',
  styleUrls: ['./patient-search.component.scss']
})
export class PatientSearchComponent implements OnInit, AfterViewInit, OnDestroy {
  private destroy$ = new Subject<void>();

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // ── Controls ────────────────────────────────────────────────────────────────
  searchCtrl     = new FormControl('');
  bloodGroupCtrl = new FormControl('');
  statusCtrl     = new FormControl('');

  // ── Table ────────────────────────────────────────────────────────────────────
  displayedColumns = ['name', 'age', 'bloodGroup', 'contact', 'wardNo',
                      'attendingDoctor', 'status', 'actions'];
  dataSource = new MatTableDataSource<Patient>();
  totalCount = 0;
  isLoading  = false;

  // ── Filter state ──────────────────────────────────────────────────────────
  private page$    = new BehaviorSubject<number>(0);
  private pageSize = 10;
  private sort$    = new BehaviorSubject<{ field: string; dir: 'asc' | 'desc' }>({ field: 'name', dir: 'asc' });

  // ── Sensitive view state ──────────────────────────────────────────────────
  expandedPatient: Patient | null = null;
  sensitiveData: Patient | null   = null;
  loadingSensitive = false;

  bloodGroups = BLOOD_GROUPS;
  statuses: PatientStatus[] = ['admitted', 'discharged', 'critical', 'stable', 'pending'];

  currentUser = inject(AuthService).currentUser;

  constructor(
    private patientSvc: PatientService,
    private notifSvc: NotificationService,
    private authSvc: AuthService
  ) {}

  ngOnInit(): void {
    // Use mock data directly for dev (no Firestore needed)
    this.loadMock();

    // Reactive search: debounce query + react to filter/page/sort changes
    combineLatest([
      this.searchCtrl.valueChanges.pipe(startWith(''), debounceTime(400), distinctUntilChanged()),
      this.bloodGroupCtrl.valueChanges.pipe(startWith('')),
      this.statusCtrl.valueChanges.pipe(startWith('')),
      this.page$,
      this.sort$
    ]).pipe(
      takeUntil(this.destroy$)
    ).subscribe(([query, bloodGroup, status, page, sort]) => {
      this.applyFilters(query ?? '', bloodGroup ?? '', status ?? '', page, sort);
    });
  }

  ngAfterViewInit(): void {
    // Wire paginator/sort to data source
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort      = this.sort;
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  // ── Local filter on mock data ─────────────────────────────────────────────
  private allPatients: Patient[] = [];

  private loadMock(): void {
    this.allPatients = MOCK_PATIENTS.map((p, i) => ({
      ...p,
      id: `PAT-${String(i + 1).padStart(4, '0')}`
    }));
    this.dataSource.data = this.allPatients;
    this.totalCount      = this.allPatients.length;
  }

  private applyFilters(
    query: string, bloodGroup: string, status: string,
    _page: number, sort: { field: string; dir: 'asc' | 'desc' }
  ): void {
    let filtered = [...this.allPatients];

    if (query.trim()) {
      const q = query.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)   ||
        p.bloodGroup.toLowerCase().includes(q) ||
        p.attendingDoctor.toLowerCase().includes(q)
      );
    }
    if (bloodGroup) filtered = filtered.filter(p => p.bloodGroup === bloodGroup);
    if (status)     filtered = filtered.filter(p => p.status === status);

    // Sort
    filtered.sort((a, b) => {
      const va = (a as any)[sort.field] ?? '';
      const vb = (b as any)[sort.field] ?? '';
      const cmp = String(va).localeCompare(String(vb));
      return sort.dir === 'asc' ? cmp : -cmp;
    });

    this.dataSource.data = filtered;
    this.totalCount      = filtered.length;
  }

  onSortChange(s: Sort): void {
    this.sort$.next({ field: s.active || 'name', dir: (s.direction as 'asc' | 'desc') || 'asc' });
  }

  onPageChange(e: PageEvent): void {
    this.pageSize = e.pageSize;
    this.page$.next(e.pageIndex);
  }

  clearFilters(): void {
    this.searchCtrl.setValue('');
    this.bloodGroupCtrl.setValue('');
    this.statusCtrl.setValue('');
    this.page$.next(0);
  }

  // ── Sensitive data access (audit-logged) ──────────────────────────────────
  async viewDetails(patient: Patient): Promise<void> {
    if (this.expandedPatient?.id === patient.id) {
      this.expandedPatient = null;
      this.sensitiveData   = null;
      return;
    }
    this.expandedPatient  = patient;
    this.loadingSensitive = true;
    this.sensitiveData    = null;

    try {
      // In prod: await this.patientSvc.getSensitiveDetails(patient.id)
      // For dev — simulate audit log + return mock sensitive data
      console.warn(`[AUDIT] Staff '${this.currentUser?.displayName}' accessed sensitive data for Patient ${patient.id}`);
      await new Promise(r => setTimeout(r, 600)); // simulate async
      this.sensitiveData = { ...patient }; // mock — has all fields
      this.notifSvc.showWarning(`Access logged: ${patient.name}'s details`);
    } catch {
      this.notifSvc.showError('Failed to retrieve sensitive details.');
    } finally {
      this.loadingSensitive = false;
    }
  }

  today = new Date();
  trackById(_: number, p: Patient): string { return p.id; }
}

import { inject } from '@angular/core';
