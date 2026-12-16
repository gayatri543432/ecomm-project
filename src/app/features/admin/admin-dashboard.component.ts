import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({ selector: 'app-admin-dashboard', standalone: true, imports: [AppShellComponent, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css',
})
export class AdminDashboardComponent {}
