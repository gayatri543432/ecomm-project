import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../core/models/commerce.models';
import { CatalogService } from '../../core/services/catalog.service';
import { AuthService, apiErrorMessage } from '../../core/services/auth.service';
import { SellerProductCacheService } from '../../core/services/seller-product-cache.service';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({
  selector: 'app-seller-products', standalone: true, imports: [AppShellComponent, RouterLink, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './seller-products.component.html',
  styleUrl: './seller-products.component.css',
})
export class SellerProductsComponent implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly sellerProductCache = inject(SellerProductCacheService);
  private readonly auth = inject(AuthService);
  readonly products = signal<Product[]>([]);
  readonly cachedProducts = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly hasUnscopedRemote = computed(() => this.products().length > 0 && !this.products().some(product => product.sellerId));
  readonly myProducts = computed(() => {
    const id = this.auth.user()?.id;
    if (!id) return [];
    const cached = this.cachedProducts().filter(product => product.sellerId === id);
    const cachedIds = new Set(cached.map(product => product._id));
    const remote = this.products().filter(product => product.sellerId === id && !cachedIds.has(product._id));
    return [...cached, ...remote];
  });
  readonly cannotScope = computed(() => this.hasUnscopedRemote() && !this.cachedProducts().length);
  ngOnInit(): void {
    const id = this.auth.user()?.id;
    if (id) this.cachedProducts.set(this.sellerProductCache.get(id));
    this.load();
  }
  load(): void { this.loading.set(true); this.error.set(''); this.catalog.products().pipe(finalize(() => this.loading.set(false))).subscribe({ next: data => this.products.set(data), error: error => this.error.set(apiErrorMessage(error)) }); }
  status(product: Product): string { return product.approvalStatus ?? product.status ?? 'Status unavailable'; }
}
