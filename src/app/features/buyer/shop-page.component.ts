import { ChangeDetectionStrategy, Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Category, Product } from '../../core/models/commerce.models';
import { CatalogService } from '../../core/services/catalog.service';
import { CartService } from '../../core/services/cart.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { apiErrorMessage } from '../../core/services/auth.service';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({
  selector: 'app-shop-page', standalone: true, imports: [AppShellComponent, FormsModule, RouterLink, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-page.component.html',
  styleUrl: './shop-page.component.css'
})
export class ShopPageComponent implements OnInit, OnDestroy {
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly wishlist = inject(WishlistService);
  private hoverTimer?: ReturnType<typeof setInterval>;
  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly currentPage = signal(1);
  readonly totalPages = signal(0);
  readonly totalItems = signal(0);
  readonly loadingMore = signal(false);
  readonly loadMoreError = signal('');
  readonly search = signal('');
  readonly selectedCategory = signal('');
  readonly priceLimit = signal(0);
  readonly sortOrder = signal('featured');
  readonly imageIndexes = signal<Record<string, number>>({});
  readonly maxPrice = computed(() => Math.max(0, ...this.products().map(product => product.price)));
  readonly filteredProducts = computed(() => {
    const query = this.search().trim().toLowerCase();
    const selected = this.selectedCategory();
    const priceLimit = this.priceLimit();
    const filtered = this.products().filter(product => {
      const categoryId = typeof product.category === 'string' ? product.category : product.category?._id;
      return (!selected || categoryId === selected) && (!priceLimit || product.price <= priceLimit) && (!query || `${product.name} ${product.description ?? ''}`.toLowerCase().includes(query));
    });
    return filtered.sort((a, b) => this.sortOrder() === 'price-low' ? a.price - b.price : this.sortOrder() === 'price-high' ? b.price - a.price : this.sortOrder() === 'name' ? a.name.localeCompare(b.name) : 0);
  });

  ngOnInit(): void { this.load(); this.catalog.categories().subscribe({ next: data => this.categories.set(data), error: () => this.categories.set([]) }); }
  ngOnDestroy(): void { this.stopHoverSlideshow(); }
  load(): void {
    this.loading.set(true); this.error.set(''); this.currentPage.set(1); this.totalPages.set(0); this.totalItems.set(0);
    this.catalog.productFeed().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: feed => { this.products.set(feed.items); this.currentPage.set(feed.pagination.page); this.totalPages.set(feed.pagination.pages); this.totalItems.set(feed.pagination.total); },
      error: error => this.error.set(apiErrorMessage(error))
    });
  }
  loadMore(): void {
    if (this.loadingMore() || this.currentPage() >= this.totalPages()) return;
    this.loadingMore.set(true); this.loadMoreError.set('');
    const nextPage = this.currentPage() + 1;
    this.catalog.productFeed(nextPage).pipe(finalize(() => this.loadingMore.set(false))).subscribe({
      next: feed => { this.products.update(items => [...items, ...feed.items]); this.currentPage.set(feed.pagination.page); this.totalPages.set(feed.pagination.pages); this.totalItems.set(feed.pagination.total); },
      error: error => this.loadMoreError.set(apiErrorMessage(error))
    });
  }
  categoryName(product: Product): string {
    if (typeof product.category === 'object' && product.category) return product.category.name;
    return this.categories().find(category => category._id === product.category)?.name ?? 'Veyora find';
  }
  categoryCount(categoryId: string): number {
    return this.products().filter(product => typeof product.category === 'string' ? product.category === categoryId : product.category?._id === categoryId).length;
  }
  categoryImage(categoryId: string): string | undefined {
    return this.products().find(product => {
      const productCategory = typeof product.category === 'string' ? product.category : product.category?._id;
      return productCategory === categoryId && (product.images?.length ?? 0) > 0;
    })?.images?.[0];
  }
  selectCategory(categoryId: string): void {
    this.selectedCategory.set(categoryId);
    this.scrollToCollection();
  }
  selectAllCategories(): void {
    this.selectedCategory.set('');
    this.scrollToCollection();
  }
  scrollToCollection(): void {
    document.getElementById('veyora-collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  imageIndex(product: Product): number { return this.imageIndexes()[product._id] ?? 0; }
  currentImage(product: Product): string | undefined { return product.images?.[this.imageIndex(product)]; }
  showImage(product: Product, direction: number): void {
    const count = product.images?.length ?? 0;
    if (count < 2) return;
    this.imageIndexes.update(indexes => ({ ...indexes, [product._id]: (this.imageIndex(product) + direction + count) % count }));
  }
  selectImage(product: Product, index: number): void { this.imageIndexes.update(indexes => ({ ...indexes, [product._id]: index })); }
  startHoverSlideshow(product: Product): void {
    this.stopHoverSlideshow();
    if ((product.images?.length ?? 0) < 2) return;
    this.hoverTimer = setInterval(() => this.showImage(product, 1), 1000);
  }
  stopHoverSlideshow(): void { if (this.hoverTimer) clearInterval(this.hoverTimer); this.hoverTimer = undefined; }
  addToCart(product: Product): void { this.cart.add(product); }
  isWishlisted(product: Product): boolean { return this.wishlist.contains(product._id); }
  toggleWishlist(product: Product): void { this.wishlist.toggle(product); }
  resetFilters(): void { this.selectedCategory.set(''); this.priceLimit.set(0); }
}
