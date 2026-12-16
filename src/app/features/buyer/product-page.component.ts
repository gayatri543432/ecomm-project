import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../core/models/commerce.models';
import { CatalogService } from '../../core/services/catalog.service';
import { CartService } from '../../core/services/cart.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { apiErrorMessage } from '../../core/services/auth.service';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({
  selector: 'app-product-page', standalone: true, imports: [AppShellComponent, CurrencyPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-page.component.html',
  styleUrl: './product-page.component.css',
})
export class ProductPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly wishlist = inject(WishlistService);
  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly saved = computed(() => { const item = this.product(); return item ? this.wishlist.contains(item._id) : false; });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const navigationProduct = (history.state as { product?: Product }).product;
    if (navigationProduct?._id === id) {
      this.product.set(navigationProduct);
      this.loading.set(false);
      return;
    }
    this.catalog.products().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: products => { this.product.set(products.find(item => item._id === id) ?? null); if (!this.product()) this.error.set('This product is no longer available.'); },
      error: error => this.error.set(apiErrorMessage(error))
    });
  }
  categoryName(): string { const category = this.product()?.category; return typeof category === 'object' && category ? category.name : 'MARKET FIND'; }
  addToCart(): void { const item = this.product(); if (item) this.cart.add(item); }
  toggleWishlist(): void { const item = this.product(); if (item) this.wishlist.toggle(item); }
}
