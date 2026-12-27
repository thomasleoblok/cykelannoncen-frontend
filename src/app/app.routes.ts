import { Routes } from '@angular/router';
import { AdListComponent } from './components/ad-list/ad-list.component';
import { AdDetailComponent } from './components/ad-detail/ad-detail.component';
import { AdCreateComponent } from './components/ad-create/ad-create.component';
import { AdEditComponent } from './components/ad-edit/ad-edit.component';
import { UserProfileComponent } from './components/user-profile/user-profile.component';
import { HomeComponent } from './components/home/home.component';
import { SearchComponent } from './components/search/search.component';
import { SignupLoginComponent } from './components/signup-login/signup-login.component';
import { ChatListComponent } from './components/chat-list/chat-list.component';
import { ChatWindowComponent } from './components/chat-window/chat-window.component';
import { FavoritesListComponent } from './components/favorites-list/favorites-list.component';
import { MyAdsComponent } from './components/my-ads/my-ads.component';
import { AdCheckoutComponent } from './components/ad-checkout/ad-checkout.component';
import { PaymentSuccessComponent } from './components/payment-success/payment-success.component';
import { PaymentCancelComponent } from './components/payment-cancel/payment-cancel.component';
import { SiteInfoComponent } from './components/site-info/site-info.component';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';
import { VerifyEmailComponent } from './components/verify-email/verify-email.component';
import { ResetPasswordComponent } from './components/reset-password/reset-password.component';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'ad/:id', component: AdDetailComponent },
  { path: 'ad-create', component: AdCreateComponent },
  { path: 'edit-ad/:id', component: AdEditComponent },
  { path: 'user-profile/:id', component: UserProfileComponent },
  { path: 'signup-login', component: SignupLoginComponent },
  { path: 'verify-email', component: VerifyEmailComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'login', redirectTo: 'signup-login', pathMatch: 'full' },
  { path: 'search', component: SearchComponent },
  { path: 'favorites', component: FavoritesListComponent },
  { path: 'my-ads', component: MyAdsComponent },
  { path: 'ad-checkout', component: AdCheckoutComponent },
  { path: 'payment/success', component: PaymentSuccessComponent },
  { path: 'payment/cancel', component: PaymentCancelComponent },
  { path: 'info', component: SiteInfoComponent },
  { path: 'messages', component: ChatListComponent },
  { path: 'chat/:userId', component: ChatWindowComponent },
  { path: 'chat/:userId/:adId', component: ChatWindowComponent },
  { path: 'admin', component: AdminDashboardComponent, canActivate: [adminGuard] }
];
