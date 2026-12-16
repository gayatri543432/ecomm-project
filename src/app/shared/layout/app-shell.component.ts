import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { UserRole } from '../../core/models/commerce.models';

interface NavItem { label: string; path: string; }

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css',
})
export class AppShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  protected readonly router = inject(Router);
  protected readonly role = computed(() => this.auth.user()?.role ?? 'buyer');
  protected readonly year = new Date().getFullYear();

  homePath(): string {
    const path: Record<UserRole, string> = { buyer: '/shop', seller: '/seller/dashboard', admin: '/admin/dashboard' };
    return path[this.role()];
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/shop']);
  }
}
