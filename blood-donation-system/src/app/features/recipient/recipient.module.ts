import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { GoogleMapsModule } from '@angular/google-maps';
import { LiveFeedComponent } from './live-feed/live-feed.component';
import { PostRequestComponent } from './post-request/post-request.component';
import { FindDonorsComponent } from './find-donors/find-donors.component';

const routes: Routes = [
  { path: 'live-feed',     component: LiveFeedComponent },
  { path: 'post-request',  component: PostRequestComponent },
  { path: 'find-donors',   component: FindDonorsComponent },
  { path: '', redirectTo: 'live-feed', pathMatch: 'full' }
];

@NgModule({
  declarations: [LiveFeedComponent, PostRequestComponent, FindDonorsComponent],
  imports: [SharedModule, GoogleMapsModule, RouterModule.forChild(routes)]
})
export class RecipientModule {}
