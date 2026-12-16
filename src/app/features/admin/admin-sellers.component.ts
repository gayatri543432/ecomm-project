import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { apiErrorMessage } from '../../core/services/auth.service';
import { AppShellComponent } from '../../shared/layout/app-shell.component';

interface SellerApplication {
  id: string;
  name: string;
  email: string;
  status: string;
}

@Component({ selector: 'app-admin-sellers', standalone: true, imports: [AppShellComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-sellers.component.html',
  styleUrl: './admin-sellers.component.css',
})
export class AdminSellersComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly sellers = signal<SellerApplication[]>([]);
  readonly loading = signal(false);
  readonly approvingId = signal('');
  readonly error = signal('');
  readonly success = signal('');

  ngOnInit(): void { this.load(); }

  load(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.api.get<unknown>('/admin/sellers').pipe(finalize(() => this.loading.set(false))).subscribe({
      next: response => this.sellers.set(parseSellers(response)),
      error: error => this.error.set(apiErrorMessage(error))
    });
  }

  approve(seller: SellerApplication): void {
    if (this.approvingId()) return;
    this.approvingId.set(seller.id);
    this.error.set('');
    this.success.set('');
    this.api.patch<unknown>(`/admin/sellers/${encodeURIComponent(seller.id)}/status`, { status: 'approved' })
      .pipe(finalize(() => this.approvingId.set('')))
      .subscribe({
        next: () => {
          this.sellers.update(items => items.map(item => item.id === seller.id ? { ...item, status: 'approved' } : item));
          this.success.set(`${seller.name} is approved and can now manage products.`);
        },
        error: error => this.error.set(apiErrorMessage(error))
      });
  }
}

function parseSellers(value: unknown): SellerApplication[] {
  const rows = findSellerList(value);
  return rows.filter(isRecord).map(item => ({
    id: String(item['_id'] ?? item['id'] ?? item['sellerId'] ?? ''),
    name: String(item['name'] ?? item['fullName'] ?? item['businessName'] ?? 'Unnamed seller'),
    email: String(item['email'] ?? ''),
    status: sellerStatus(item)
  })).filter(seller => seller.id.length > 0);
}

function findSellerList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return [];
  for (const key of ['sellers', 'items']) if (Array.isArray(value[key])) return value[key] as unknown[];
  return findSellerList(value['data']);
}

function sellerStatus(value: Record<string, unknown>): string {
  if (typeof value['approved'] === 'boolean') return value['approved'] ? 'approved' : 'pending';
  const raw = value['status'] ?? value['approvalStatus'] ?? value['sellerStatus'];
  return typeof raw === 'string' && raw.trim() ? raw : 'pending';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}
