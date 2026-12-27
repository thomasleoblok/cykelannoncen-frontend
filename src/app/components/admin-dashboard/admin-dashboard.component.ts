import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize } from 'rxjs';
import { SharedModule } from '../../shared.module';
import { AdminConfigHealth, AdminOverview, AdminStats } from '../../models/admin.model';
import { AdminService } from '../../services/admin.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss'
})
export class AdminDashboardComponent implements OnInit {
  loading = false;
  configHealth: AdminConfigHealth | null = null;
  stats: AdminStats | null = null;

  constructor(
    private adminService: AdminService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.loadOverview();
  }

  loadOverview(): void {
    this.loading = true;

    this.adminService
      .getOverview()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (response) => {
          const overview: AdminOverview = response.data;
          this.configHealth = overview.configHealth;
          this.stats = overview.stats;
        },
        error: (error) => {
          if (error?.status === 403) {
            this.notificationService.error('Adgang nægtet. Kun administratorer må se dette panel.');
          } else {
            this.notificationService.error('Kunne ikke hente admin-data.');
          }
        }
      });
  }

  get configChecks(): AdminConfigHealth['checks'] {
    return this.configHealth?.checks ?? [];
  }
}
