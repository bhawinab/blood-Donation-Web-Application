import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { GoogleMapsModule } from '@angular/google-maps';
import { AdminDashboardComponent } from './dashboard/admin-dashboard.component';
import { InventoryComponent } from './inventory/inventory.component';
import { ManageDonorsComponent } from './donors/manage-donors.component';
import { ManageRequestsComponent } from './requests/manage-requests.component';
import { PatientSearchComponent } from './patient-search/patient-search.component';
import { ManageStaffComponent } from './staff/manage-staff.component';
import { RegisterPatientComponent } from './register-patient/register-patient.component';
import { roleGuard } from '../../core/guards/role.guard';

const routes: Routes = [
  { path: 'dashboard',       component: AdminDashboardComponent, canActivate: [roleGuard(['admin'])] },
  { path: 'inventory',       component: InventoryComponent,      canActivate: [roleGuard(['admin'])] },
  { path: 'donors',          component: ManageDonorsComponent,    canActivate: [roleGuard(['admin'])] },
  { path: 'requests',        component: ManageRequestsComponent,  canActivate: [roleGuard(['admin'])] },
  { path: 'staff',           component: ManageStaffComponent,     canActivate: [roleGuard(['admin'])] },
  { path: 'patients',        component: PatientSearchComponent,   canActivate: [roleGuard(['admin', 'staff'])] },
  { path: 'register-patient', component: RegisterPatientComponent, canActivate: [roleGuard(['staff', 'admin'])] },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];

@NgModule({
  declarations: [
    AdminDashboardComponent,
    InventoryComponent,
    ManageDonorsComponent,
    ManageRequestsComponent,
    PatientSearchComponent,
    ManageStaffComponent,
    RegisterPatientComponent
  ],
  imports: [SharedModule, GoogleMapsModule, RouterModule.forChild(routes)]
})
export class AdminModule {}
