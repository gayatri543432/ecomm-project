import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Category, CreateProductRequest } from '../../core/models/commerce.models';
import { CatalogService } from '../../core/services/catalog.service';
import { AuthService, apiErrorMessage } from '../../core/services/auth.service';
import { SellerProductCacheService } from '../../core/services/seller-product-cache.service';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({
  selector: 'app-add-product', standalone: true, imports: [AppShellComponent, ReactiveFormsModule, CurrencyPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './add-product.component.html',
  styleUrl: './add-product.component.css',
})
export class AddProductComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly catalog = inject(CatalogService);
  private readonly sellerProductCache = inject(SellerProductCacheService);
  protected readonly auth = inject(AuthService);
  readonly categories = signal<Category[]>([]);
  readonly categoriesLoading = signal(true);
  readonly categoryError = signal('');
  readonly submitting = signal(false);
  readonly submitError = signal('');
  readonly success = signal(false);
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.maxLength(2000)]],
    price: [0, [Validators.required, Validators.min(0.01)]],
    stock: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
    category: ['', Validators.required],
    imageUrl: ['', Validators.pattern(/^https?:\/\/\S+$/i)]
  });

  ngOnInit(): void { this.loadCategories(); }
  initial(): string { return this.form.controls.name.value.trim().slice(0, 1).toUpperCase() || '✳'; }
  categoryName(): string { return this.categories().find(item => item._id === this.form.controls.category.value)?.name ?? ''; }
  fieldError(name: 'name' | 'description' | 'price' | 'stock' | 'category' | 'imageUrl'): string {
    const control = this.form.controls[name];
    if (!control.touched) return '';
    if (control.hasError('required')) return 'This field is required.';
    if (control.hasError('min')) return name === 'price' ? 'Price must be greater than zero.' : 'Stock cannot be negative.';
    if (control.hasError('pattern')) return name === 'imageUrl' ? 'Enter a valid http or https image URL.' : 'Enter a whole number of items.';
    if (control.hasError('maxlength')) return name === 'name' ? 'Use 120 characters or fewer.' : 'Use 2,000 characters or fewer.';
    return '';
  }
  loadCategories(): void {
    this.categoriesLoading.set(true); this.categoryError.set('');
    this.catalog.categories().pipe(finalize(() => this.categoriesLoading.set(false))).subscribe({
      next: categories => this.categories.set(categories),
      error: error => { this.categories.set([]); this.categoryError.set(apiErrorMessage(error)); }
    });
  }
  submit(): void {
    if (this.submitting() || this.form.invalid || !this.categories().length) { this.form.markAllAsTouched(); return; }
    this.submitError.set(''); this.submitting.set(true);
    const { imageUrl, ...product } = this.form.getRawValue();
    const request: CreateProductRequest = imageUrl.trim() ? { ...product, images: [imageUrl.trim()] } : product;
    this.catalog.createProduct(request).pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: response => {
        const sellerId = this.auth.user()?.id;
        if (sellerId) this.sellerProductCache.remember(sellerId, request, response);
        this.success.set(true);
        this.form.reset({ name: '', description: '', price: 0, stock: 0, category: '', imageUrl: '' });
      },
      error: error => this.submitError.set(apiErrorMessage(error))
    });
  }
}
