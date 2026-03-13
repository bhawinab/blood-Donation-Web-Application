import { Component, OnInit, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil, map } from 'rxjs/operators';
import { BloodStockService } from '../../../core/services/blood-stock.service';
import { BloodRequestService } from '../../../core/services/blood-request.service';
import { DonorService } from '../../../core/services/donor.service';
import { GeolocationService, Coordinates } from '../../../core/services/geolocation.service';
import { BloodStock } from '../../../core/models/blood-stock.model';
import { BloodRequest } from '../../../core/models/blood-request.model';
import { User, BloodGroup } from '../../../core/models/user.model';
import { BLOOD_GROUPS } from '../../../core/models/blood-stock.model';
import { MOCK_PATIENTS } from '../../../core/services/patient.service';
import { environment } from '../../../../environments/environment';

export interface InventorySummaryItem {
  bloodGroup: BloodGroup;
  units: number;
  status: string;
}

interface BloodAvailabilityItem {
  bloodGroup: BloodGroup;
  units: number;
  status: string;
  percentage: number;
}

interface PatientStatusItem {
  label: string;
  count: number;
  percentage: number;
  color: string;
}

interface DonutSegment {
  color: string;
  dashArray: string;
  dashOffset: string;
}

const STATUS_COLORS: Record<string, string> = {
  critical:   '#e74c3c',
  admitted:   '#e67e22',
  stable:     '#27ae60',
  pending:    '#f39c12',
  discharged: '#2980b9'
};

const MAX_CAPACITY_PER_GROUP = 100; // max units considered 100% for display

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Stats
  totalDonors = 0;
  pendingVerifications = 0;
  openRequests = 0;
  criticalRequests = 0;
  totalUnits = 0;
  criticalStockCount = 0;
  totalPatients = 0;
  criticalPatients = 0;

  // Patient status distribution
  patientStatusList: PatientStatusItem[] = [];
  patientChartSegments: DonutSegment[] = [];

  // Blood availability
  bloodAvailability: BloodAvailabilityItem[] = [];

  // Streams
  recentRequests$!: Observable<BloodRequest[]>;
  inventorySummary$!: Observable<InventorySummaryItem[]>;
  unverifiedDonors$!: Observable<User[]>;

  // Map
  mapApiLoaded = false;
  mapCenter: google.maps.LatLngLiteral = { lat: 20.5937, lng: 78.9629 };
  mapZoom = 5;
  mapOptions: google.maps.MapOptions = {
    styles: [
      { elementType: 'geometry', stylers: [{ color: '#1d1d1d' }] },
      { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
      { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e0e1a' }] }
    ],
    disableDefaultUI: true,
    zoomControl: true
  };
  bloodBankMarkers: { position: google.maps.LatLngLiteral; title: string }[] = [
    { position: { lat: 19.076, lng: 72.877 }, title: 'Mumbai Blood Bank' },
    { position: { lat: 28.644, lng: 77.216 }, title: 'Delhi Blood Bank' },
    { position: { lat: 12.971, lng: 77.594 }, title: 'Bangalore Blood Bank' },
    { position: { lat: 22.572, lng: 88.363 }, title: 'Kolkata Blood Bank' },
    { position: { lat: 13.082, lng: 80.270 }, title: 'Chennai Blood Bank' },
    { position: { lat: 17.385, lng: 78.486 }, title: 'Hyderabad Blood Bank' }
  ];
  markerOptions: google.maps.MarkerOptions = { draggable: false };

  bloodGroups = BLOOD_GROUPS;
  mapsApiKey = environment.googleMapsApiKey;

  constructor(
    private stockService: BloodStockService,
    private requestService: BloodRequestService,
    private donorService: DonorService,
    private geoService: GeolocationService
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
    this.loadPatientStats();
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  private loadDashboardData(): void {
    // Recent open requests
    this.recentRequests$ = this.requestService.getLiveRequests().pipe(
      map(r => r.slice(0, 5)),
      takeUntil(this.destroy$)
    );

    // Inventory summary (for the old overview — kept for backward compat)
    this.inventorySummary$ = this.stockService.getInventorySummary().pipe(
      map(summary => BLOOD_GROUPS.map(bg => ({
        bloodGroup: bg,
        units: summary[bg] || 0,
        status: this.getStatus(summary[bg] || 0)
      }))),
      takeUntil(this.destroy$)
    );

    // Stats
    this.requestService.getLiveRequests().pipe(takeUntil(this.destroy$))
      .subscribe(reqs => {
        this.openRequests = reqs.length;
        this.criticalRequests = reqs.filter(r => r.urgency === 'critical').length;
      });

    this.donorService.getAllDonors().pipe(takeUntil(this.destroy$))
      .subscribe(donors => {
        this.totalDonors = donors.length;
        this.pendingVerifications = donors.filter(d => !d.isVerified).length;
        this.unverifiedDonors$ = new Observable(obs => obs.next(donors.filter(d => !d.isVerified)));
      });

    this.stockService.getAllStock().pipe(takeUntil(this.destroy$))
      .subscribe(stock => {
        this.totalUnits = stock.reduce((s, i) => s + i.units, 0);
        this.criticalStockCount = stock.filter(s => s.status === 'critical').length;
        this.buildBloodAvailability(stock);
      });
  }

  private loadPatientStats(): void {
    const patients = MOCK_PATIENTS;
    this.totalPatients = patients.length;
    this.criticalPatients = patients.filter(p => p.status === 'critical').length;

    // Count per status
    const statusMap = new Map<string, number>();
    patients.forEach(p => {
      statusMap.set(p.status, (statusMap.get(p.status) || 0) + 1);
    });

    // Build status list with percentages
    this.patientStatusList = [];
    statusMap.forEach((count, status) => {
      this.patientStatusList.push({
        label: status.charAt(0).toUpperCase() + status.slice(1),
        count,
        percentage: Math.round((count / this.totalPatients) * 100),
        color: STATUS_COLORS[status] || '#888'
      });
    });

    // Sort by count descending
    this.patientStatusList.sort((a, b) => b.count - a.count);

    // Build donut chart segments
    this.buildDonutSegments();
  }

  private buildDonutSegments(): void {
    const circumference = 2 * Math.PI * 50; // r=50
    let offset = 0;
    this.patientChartSegments = [];

    this.patientStatusList.forEach(s => {
      const pct = s.count / this.totalPatients;
      const segLen = pct * circumference;
      const gap = 2; // small gap between segments
      this.patientChartSegments.push({
        color: s.color,
        dashArray: `${Math.max(segLen - gap, 0)} ${circumference - Math.max(segLen - gap, 0)}`,
        dashOffset: `${-offset}`
      });
      offset += segLen;
    });
  }

  private buildBloodAvailability(stock: BloodStock[]): void {
    // Aggregate units per blood group
    const unitsMap = new Map<string, number>();
    BLOOD_GROUPS.forEach(bg => unitsMap.set(bg, 0));
    stock.forEach(s => {
      unitsMap.set(s.bloodGroup, (unitsMap.get(s.bloodGroup) || 0) + s.units);
    });

    this.bloodAvailability = BLOOD_GROUPS.map(bg => {
      const units = unitsMap.get(bg) || 0;
      const status = this.getStatus(units);
      const percentage = Math.min(Math.round((units / MAX_CAPACITY_PER_GROUP) * 100), 100);
      return { bloodGroup: bg, units, status, percentage };
    });
  }

  private getStatus(units: number): string {
    if (units < 5)  return 'critical';
    if (units < 15) return 'low';
    if (units < 50) return 'adequate';
    return 'surplus';
  }

  getStatusLabel(units: number): string {
    const s = this.getStatus(units);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  getProgressColor(units: number): string {
    const s = this.getStatus(units);
    return { critical: '#e74c3c', low: '#f39c12', adequate: '#27ae60', surplus: '#2980b9' }[s] || '#888';
  }
}
