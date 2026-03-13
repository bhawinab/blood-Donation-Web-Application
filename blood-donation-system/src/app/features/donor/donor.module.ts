import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { DonorProfileComponent } from './profile/donor-profile.component';
import { DonorHistoryComponent } from './history/donor-history.component';

const routes: Routes = [
  { path: 'profile', component: DonorProfileComponent },
  { path: 'history', component: DonorHistoryComponent },
  { path: '', redirectTo: 'profile', pathMatch: 'full' }
];

@NgModule({
  declarations: [DonorProfileComponent, DonorHistoryComponent],
  imports: [SharedModule, RouterModule.forChild(routes)]
})
export class DonorModule {}
