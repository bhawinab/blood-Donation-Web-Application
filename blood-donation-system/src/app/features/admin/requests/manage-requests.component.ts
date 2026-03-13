import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { BloodRequestService } from '../../../core/services/blood-request.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BloodRequest } from '../../../core/models/blood-request.model';

@Component({
  selector: 'app-manage-requests',
  template: `
<div class="manage-requests-page">
  <div class="container">
    <div class="page-header">
      <h1>Manage Blood Requests</h1>
      <p>View all live requests and mark them as fulfilled once blood has been supplied</p>
    </div>

    <div class="table-controls">
      <mat-form-field appearance="outline" class="table-search">
        <mat-label>Search requests...</mat-label>
        <input matInput (keyup)="applyFilter($event)" id="req-manage-search"/>
        <mat-icon matPrefix>search</mat-icon>
      </mat-form-field>
    </div>

    <div class="data-table-container">
      <table mat-table [dataSource]="dataSource" matSort>
        <ng-container matColumnDef="hospitalName">
          <th mat-header-cell *matHeaderCellDef mat-sort-header>Hospital</th>
          <td mat-cell *matCellDef="let r"><strong>{{ r.hospitalName }}</strong></td>
        </ng-container>

        <ng-container matColumnDef="bloodGroup">
          <th mat-header-cell *matHeaderCellDef>Blood Group</th>
          <td mat-cell *matCellDef="let r"><span class="blood-badge">{{ r.bloodGroup }}</span></td>
        </ng-container>

        <ng-container matColumnDef="unitsRequired">
          <th mat-header-cell *matHeaderCellDef mat-sort-header>Units</th>
          <td mat-cell *matCellDef="let r">{{ r.unitsRequired }}</td>
        </ng-container>

        <ng-container matColumnDef="city">
          <th mat-header-cell *matHeaderCellDef mat-sort-header>Location</th>
          <td mat-cell *matCellDef="let r">{{ r.city }}, {{ r.state }}</td>
        </ng-container>

        <ng-container matColumnDef="urgency">
          <th mat-header-cell *matHeaderCellDef>Urgency</th>
          <td mat-cell *matCellDef="let r">
            <span class="status-chip" [class]="r.urgency">
              <span class="dot" [class.pulse]="r.urgency === 'critical'"></span>
              {{ r.urgency | titlecase }}
            </span>
          </td>
        </ng-container>

        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let r">
            <span class="status-chip" [class]="r.status">{{ r.status | titlecase }}</span>
          </td>
        </ng-container>

        <ng-container matColumnDef="createdAt">
          <th mat-header-cell *matHeaderCellDef mat-sort-header>Posted</th>
          <td mat-cell *matCellDef="let r">{{ r.createdAt | timeAgo }}</td>
        </ng-container>

        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef>Actions</th>
          <td mat-cell *matCellDef="let r">
            <button mat-flat-button color="primary" *ngIf="r.status === 'open'"
                    (click)="fulfill(r.id, r.unitsRequired)"
                    [id]="'fulfill-' + r.id"
                    style="border-radius:20px;font-size:0.8rem;margin-right:4px">
              <mat-icon>check</mat-icon> Fulfill
            </button>
            <button mat-icon-button color="warn" *ngIf="r.status === 'open'"
                    (click)="cancel(r.id)" [id]="'cancel-' + r.id" matTooltip="Cancel request">
              <mat-icon>cancel</mat-icon>
            </button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
      </table>
      <mat-paginator [pageSizeOptions]="[10, 25, 50]" showFirstLastButtons></mat-paginator>
    </div>
  </div>
</div>`,
  styles: [`.manage-requests-page { padding: var(--spacing-lg) 0 var(--spacing-2xl); }
            .table-controls { margin-bottom: var(--spacing-md); .table-search { max-width: 400px; } }`]
})
export class ManageRequestsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  displayedColumns = ['hospitalName', 'bloodGroup', 'unitsRequired', 'city', 'urgency', 'status', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<BloodRequest>();

  constructor(
    private requestService: BloodRequestService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.requestService.getLiveRequests().pipe(takeUntil(this.destroy$)).subscribe(requests => {
      this.dataSource.data = requests;
      setTimeout(() => { this.dataSource.paginator = this.paginator; this.dataSource.sort = this.sort; });
    });
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  applyFilter(event: Event): void {
    this.dataSource.filter = (event.target as HTMLInputElement).value.trim().toLowerCase();
  }

  async fulfill(id: string, units: number): Promise<void> {
    await this.requestService.fulfillRequest(id, units);
    this.notificationService.showSuccess('Request marked as fulfilled!');
  }

  async cancel(id: string): Promise<void> {
    await this.requestService.cancelRequest(id);
    this.notificationService.showWarning('Request cancelled.');
  }
}
