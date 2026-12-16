import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../core/models/commerce.models';
import { CatalogService } from '../../core/services/catalog.service';
import { AuthService, apiErrorMessage } from '../../core/services/auth.service';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({
  selector: 'app-seller-dashboard', standalone: true, imports: [AppShellComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './seller-dashboard.component.html',
  styleUrl: './seller-dashboard.component.css',
})
export class SellerDashboardComponent implements OnInit {
  private readonly catalog = inject(CatalogService);
  protected readonly auth = inject(AuthService);
  readonly allProducts = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly myProducts = computed(() => {
    const sellerId = this.auth.user()?.id;
    return sellerId ? this.allProducts().filter(product => product.sellerId === sellerId) : [];
  });
  readonly pendingCount = computed(() => this.myProducts().filter(product => this.status(product).toLowerCase() === 'pending').length);
  readonly stockCount = computed(() => this.myProducts().filter(product => product.stock > 0).length);
  ngOnInit(): void { this.catalog.products().pipe(finalize(() => this.loading.set(false))).subscribe({ next: data => this.allProducts.set(data), error: error => this.error.set(apiErrorMessage(error)) }); }
  status(product: Product): string { return product.approvalStatus ?? product.status ?? 'Status unavailable'; }
}
