import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({ selector: 'app-admin-orders', standalone: true, imports: [AppShellComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-orders.component.html',
  styleUrl: './admin-orders.component.css',
})
export class AdminOrdersComponent {}
