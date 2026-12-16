import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({ selector: 'app-orders-page', standalone: true, imports: [AppShellComponent, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders-page.component.html',
  styleUrl: './orders-page.component.css',
})
export class OrdersPageComponent {}
