import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Category } from '../../core/models/commerce.models';
import { CatalogService } from '../../core/services/catalog.service';
import { apiErrorMessage } from '../../core/services/auth.service';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

@Component({ selector: 'app-admin-categories', standalone: true, imports: [AppShellComponent, ReactiveFormsModule], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-categories.component.html',
  styleUrl: './admin-categories.component.css',
})
export class AdminCategoriesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly catalog = inject(CatalogService);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly error = signal('');
  readonly createError = signal('');
  readonly success = signal('');
  readonly form = this.fb.nonNullable.group({ name: ['', Validators.required], description: [''] });

  ngOnInit(): void { this.load(); }

  nameError(): string {
    const name = this.form.controls.name;
    return name.touched && name.hasError('required') ? 'Category name is required.' : '';
  }

  load(): void {
    this.loading.set(true); this.error.set('');
    this.catalog.categories().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: categories => this.categories.set(categories),
      error: error => this.error.set(apiErrorMessage(error))
    });
  }

  submit(): void {
    if (this.submitting() || this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true); this.createError.set(''); this.success.set('');
    const { name, description } = this.form.getRawValue();
    this.catalog.createCategory(name.trim(), description.trim() || undefined)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.form.reset({ name: '', description: '' });
          this.success.set(`“${name.trim()}” was added. Sellers can now select it.`);
          this.load();
        },
        error: error => this.createError.set(apiErrorMessage(error))
      });
  }
}
