import { Injectable, computed, signal } from '@angular/core';
import { Product } from '../models/commerce.models';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CartNotice {
  title: string;
  productName: string;
  message: string;
  kind: 'success' | 'info';
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly state = signal<CartItem[]>(readCart());
  readonly items = this.state.asReadonly();
  readonly count = computed(() => this.state().reduce((sum, item) => sum + item.quantity, 0));
  readonly total = computed(() => this.state().reduce((sum, item) => sum + item.product.price * item.quantity, 0));
  readonly notice = signal<CartNotice | null>(null);
  private noticeTimer?: ReturnType<typeof setTimeout>;

  add(product: Product): void {
    const existing = this.state().find(item => item.product._id === product._id);
    if (product.stock < 1) {
      this.showNotice({
        title: 'This find is sold out',
        productName: product.name,
        message: 'It could not be added to your bag.',
        kind: 'info',
      });
      return;
    }

    if (existing && existing.quantity >= product.stock) {
      this.showNotice({
        title: 'Your bag is up to date',
        productName: product.name,
        message: `You already have all ${product.stock} available in your bag.`,
        kind: 'info',
      });
      return;
    }

    this.state.update(items => {
      if (existing) return items.map(item => item.product._id === product._id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item);
      return [...items, { product, quantity: 1 }];
    });
    this.persist();
    this.showNotice({
      title: 'Added to your bag',
      productName: product.name,
      message: 'Your find is waiting in your shopping bag.',
      kind: 'success',
    });
  }

  dismissNotice(): void {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.noticeTimer = undefined;
    this.notice.set(null);
  }

  setQuantity(productId: string, quantity: number): void {
    this.state.update(items => items.map(item => item.product._id === productId
      ? { ...item, quantity: Math.max(1, Math.min(Math.floor(quantity), item.product.stock)) }
      : item));
    this.persist();
  }

  remove(productId: string): void {
    this.state.update(items => items.filter(item => item.product._id !== productId));
    this.persist();
  }

  clear(): void {
    this.state.set([]);
    this.persist();
  }

  private persist(): void {
    if (typeof localStorage !== 'undefined') localStorage.setItem('ecomm.cart', JSON.stringify(this.state()));
  }

  private showNotice(notice: CartNotice): void {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.notice.set(notice);
    this.noticeTimer = setTimeout(() => {
      this.notice.set(null);
      this.noticeTimer = undefined;
    }, 4000);
  }
}

function readCart(): CartItem[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const parsed: unknown = JSON.parse(localStorage.getItem('ecomm.cart') ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(item => item && typeof item === 'object' && 'product' in item && 'quantity' in item) as CartItem[];
  } catch {
    return [];
  }
}
