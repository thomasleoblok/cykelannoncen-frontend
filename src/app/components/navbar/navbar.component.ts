import { Component, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { MatToolbarModule } from '@angular/material/toolbar';
import { UserDto } from '../../models/auth.model';
import { Router, RouterModule } from '@angular/router';  
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.service';
import { Subject, takeUntil } from 'rxjs';
import { MatBadgeModule } from '@angular/material/badge';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [ SharedModule, MatToolbarModule, RouterModule, MatSidenavModule, MatBadgeModule, MatSnackBarModule ],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent implements OnInit, OnDestroy {
  user: UserDto | null = null;
  isAdmin = false;
  unreadCount: number = 0;
  isSidenavOpen = false;
  private destroy$ = new Subject<void>();
  @ViewChild('sidenav') sidenav!: MatSidenav;
  constructor(
    private router: Router, 
    private authService: AuthService,
    private chatService: ChatService,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.authService.getLoggedInUser()
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        this.user = user;
        this.isAdmin = !!user && this.authService.isAdmin();
        
        // Initialize SignalR when user logs in
        if (user) {
          this.chatService.startConnection('');
          
          // Subscribe to unread count updates
          this.chatService.unreadCount$
            .pipe(takeUntil(this.destroy$))
            .subscribe(count => {
              this.unreadCount = count;
            });
        } else {
          // Disconnect SignalR when user logs out
          this.chatService.stopConnection();
          this.isAdmin = false;
          this.unreadCount = 0;
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.chatService.stopConnection();
  }

  navigateTo(route: string) {
    this.router.navigate([route]);
  }
  
  logout() {
    this.chatService.stopConnection();
    this.authService.logout();
    this.snackBar.open('Du er nu logget ud', 'Luk', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['success-snackbar']
    });
    this.router.navigate(['/']);
  }

  navigateToMessages() {
    this.router.navigate(['/messages']);
  }

  toggleSidenav() {
    this.isSidenavOpen = !this.sidenav.opened;
    this.sidenav.toggle();
  }

  onSidenavOpenedChange(isOpened: boolean) {
    this.isSidenavOpen = isOpened;
  }
  
}
