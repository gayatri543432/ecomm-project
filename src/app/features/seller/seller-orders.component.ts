import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({ selector: 'app-seller-orders', standalone: true, imports: [AppShellComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './seller-orders.component.html',
  styleUrl: './seller-orders.component.css',
})
export class SellerOrdersComponent {}
