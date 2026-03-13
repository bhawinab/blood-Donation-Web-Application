import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

const routes: Routes = [
  { path: '', redirectTo: '/auth/login', pathMatch: 'full' },

  // Auth routes (public)
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.module').then(m => m.AuthModule)
  },

  // Admin + Staff routes (guarded)
  {
    path: 'admin',
    canActivate: [authGuard],
    loadChildren: () => import('./features/admin/admin.module').then(m => m.AdminModule)
  },

  // Donor routes
  {
    path: 'donor',
    canActivate: [authGuard, roleGuard(['donor'])],
    loadChildren: () => import('./features/donor/donor.module').then(m => m.DonorModule)
  },

  // Recipient routes
  {
    path: 'recipient',
    canActivate: [authGuard, roleGuard(['recipient'])],
    loadChildren: () => import('./features/recipient/recipient.module').then(m => m.RecipientModule)
  },

  // Catch-all
  { path: '**', redirectTo: '/auth/login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
