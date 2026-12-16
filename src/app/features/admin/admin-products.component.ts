import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { finalize } from 'rxjs';
import { Product } from '../../core/models/commerce.models';
import { CatalogService } from '../../core/services/catalog.service';
import { ApiService } from '../../core/services/api.service';
import { apiErrorMessage } from '../../core/services/auth.service';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

type ProductApprovalStatus = 'approved' | 'rejected' | 'pending';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [AppShellComponent, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './admin-products.component.css',
  templateUrl: './admin-products.component.html',
})
export class AdminProductsComponent implements OnInit, OnDestroy {
  private readonly catalog = inject(CatalogService);
  private readonly api = inject(ApiService);
  private rotationTimer?: ReturnType<typeof setInterval>;
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly updatingId = signal('');
  readonly error = signal('');
  readonly success = signal('');
  readonly imageIndexes = signal<Record<string, number>>({});

  ngOnInit(): void {
    this.load();
    this.rotationTimer = setInterval(() => {
      for (const product of this.products())
        if ((product.images?.length ?? 0) > 1) this.showImage(product, 1);
    }, 4500);
  }

  ngOnDestroy(): void {
    if (this.rotationTimer) clearInterval(this.rotationTimer);
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.catalog
      .products()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data) => {
          this.products.set(data);
          this.imageIndexes.set({});
        },
        error: (err) => this.error.set(apiErrorMessage(err)),
      });
  }

  imageIndex(product: Product): number {
    return this.imageIndexes()[product._id] ?? 0;
  }
  currentImage(product: Product): string | undefined {
    return product.images?.[this.imageIndex(product)];
  }
  showImage(product: Product, direction: number): void {
    const count = product.images?.length ?? 0;
    if (count < 2) return;
    const next = (this.imageIndex(product) + direction + count) % count;
    this.imageIndexes.update((indexes) => ({
      ...indexes,
      [product._id]: next,
    }));
  }
  selectImage(product: Product, index: number): void {
    this.imageIndexes.update((indexes) => ({
      ...indexes,
      [product._id]: index,
    }));
  }

  status(product: Product): string {
    return product.approvalStatus ?? product.status ?? 'Status unavailable';
  }
  canApprove(product: Product): boolean {
    return ['pending', 'rejected'].includes(this.status(product).toLowerCase());
  }
  canReject(product: Product): boolean {
    return ['pending', 'approved'].includes(this.status(product).toLowerCase());
  }
  canMarkPending(product: Product): boolean {
    return ['approved', 'rejected'].includes(
      this.status(product).toLowerCase(),
    );
  }

  setStatus(product: Product, status: ProductApprovalStatus): void {
    if (this.updatingId()) return;
    this.updatingId.set(product._id);
    this.error.set('');
    this.success.set('');
    this.api
      .patch<unknown>(
        `/admin/products/${encodeURIComponent(product._id)}/approval`,
        { status },
      )
      .pipe(finalize(() => this.updatingId.set('')))
      .subscribe({
        next: () => {
          this.products.update((items) =>
            items.map((item) =>
              item._id === product._id
                ? { ...item, approvalStatus: status }
                : item,
            ),
          );
          this.success.set(`${product.name} marked ${status}.`);
        },
        error: (error) => this.error.set(apiErrorMessage(error)),
      });
  }
}
