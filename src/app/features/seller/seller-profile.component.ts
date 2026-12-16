import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppShellComponent } from '../../shared/layout/app-shell.component';
import { AuthService } from '../../core/services/auth.service';

@Component({ selector: 'app-seller-profile', standalone: true, imports: [AppShellComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './seller-profile.component.html',
  styleUrl: './seller-profile.component.css',
})
export class SellerProfileComponent { protected readonly auth = inject(AuthService); }
