import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppShellComponent } from '../../shared/layout/app-shell.component';
import { AuthService } from '../../core/services/auth.service';

@Component({ selector: 'app-profile-page', standalone: true, imports: [AppShellComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile-page.component.html',
  styleUrl: './profile-page.component.css',
})
export class ProfilePageComponent { protected readonly auth = inject(AuthService); }
