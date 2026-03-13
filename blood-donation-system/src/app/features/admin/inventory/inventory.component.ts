import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormControl, Validators } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { Subject, combineLatest, BehaviorSubject } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged, startWith } from 'rxjs/operators';
import { BloodStockService } from '../../../core/services/blood-stock.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BloodStock, BLOOD_GROUPS, getStockStatus } from '../../../core/models/blood-stock.model';

@Component({
  selector: 'app-inventory',
  templateUrl: './inventory.component.html',
  styleUrls: ['./inventory.component.scss']
})
export class InventoryComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  displayedColumns = ['bloodGroup', 'units', 'status', 'bloodBankName', 'city', 'expiryDate', 'batchNumber', 'actions'];
  dataSource = new MatTableDataSource<BloodStock>();
  totalCount = 0;

  // Filter controls
  searchCtrl          = new FormControl('');
  bloodGroupFilterCtrl = new FormControl('');
  statusFilterCtrl     = new FormControl('');

  addForm!: FormGroup;
  showAddForm = false;
  isSubmitting = false;
  bloodGroups = BLOOD_GROUPS;
  today = new Date();

  private allStock: BloodStock[] = [];

  constructor(
    private stockService: BloodStockService,
    private notificationService: NotificationService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.addForm = this.fb.group({
      bloodGroup:    ['', Validators.required],
      units:         [1, [Validators.required, Validators.min(1)]],
      bloodBankName: ['', Validators.required],
      bloodBankId:   ['bank-001'],
      city:          ['', Validators.required],
      batchNumber:   ['', Validators.required],
      collectedDate: [new Date(), Validators.required],
      expiryDate:    ['', Validators.required],
      notes:         ['']
    });

    this.stockService.getAllStock()
      .pipe(takeUntil(this.destroy$))
      .subscribe(stocks => {
        this.allStock = stocks;
        this.dataSource.data = stocks;
        this.totalCount = stocks.length;
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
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
    let filtered = [...this.allStock];

    if (query.trim()) {
      const q = query.toLowerCase();
      filtered = filtered.filter(s =>
        s.bloodGroup.toLowerCase().includes(q) ||
        s.bloodBankName.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.batchNumber.toLowerCase().includes(q)
      );
    }
    if (bloodGroup) filtered = filtered.filter(s => s.bloodGroup === bloodGroup);
    if (status)     filtered = filtered.filter(s => s.status === status);

    this.dataSource.data = filtered;
    this.totalCount = filtered.length;
  }

  clearFilters(): void {
    this.searchCtrl.setValue('');
    this.bloodGroupFilterCtrl.setValue('');
    this.statusFilterCtrl.setValue('');
  }

  async addStock(): Promise<void> {
    if (this.addForm.invalid) { this.addForm.markAllAsTouched(); return; }
    this.isSubmitting = true;
    try {
      const val = this.addForm.value;
      await this.stockService.addStock({
        ...val,
        collectedDate: new Date(val.collectedDate),
        expiryDate:    new Date(val.expiryDate)
      });
      this.notificationService.showSuccess('Blood stock entry added successfully!');
      this.showAddForm = false;
      this.addForm.reset();
    } catch {
      this.notificationService.showError('Failed to add stock entry.');
    } finally {
      this.isSubmitting = false;
    }
  }

  async removeEntry(id: string): Promise<void> {
    if (!confirm('Remove this stock entry?')) return;
    await this.stockService.removeStock(id);
    this.notificationService.showSuccess('Entry removed.');
  }

  isExpired(expiryDate: any): boolean {
    const d = expiryDate?.toDate ? expiryDate.toDate() : new Date(expiryDate);
    return d < new Date();
  }

  daysUntilExpiry(expiryDate: any): number {
    const d = expiryDate?.toDate ? expiryDate.toDate() : new Date(expiryDate);
    return Math.ceil((d.getTime() - Date.now()) / 86400000);
  }
}
