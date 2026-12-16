import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({ selector: 'app-admin-buyers', standalone: true, imports: [AppShellComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-buyers.component.html',
  styleUrl: './admin-buyers.component.css',
})
export class AdminBuyersComponent {}
