import { Injectable, computed, signal } from '@angular/core';
import { Product } from '../models/commerce.models';

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly state = signal<Product[]>(readWishlist());
  readonly products = this.state.asReadonly();
  readonly count = computed(() => this.state().length);

  contains(productId: string): boolean { return this.state().some(product => product._id === productId); }
  toggle(product: Product): void {
    this.state.update(items => items.some(item => item._id === product._id)
      ? items.filter(item => item._id !== product._id)
      : [...items, product]);
    this.persist();
  }
  remove(productId: string): void { this.state.update(items => items.filter(item => item._id !== productId)); this.persist(); }
  private persist(): void { if (typeof localStorage !== 'undefined') localStorage.setItem('ecomm.wishlist', JSON.stringify(this.state())); }
}

function readWishlist(): Product[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const parsed: unknown = JSON.parse(localStorage.getItem('ecomm.wishlist') ?? '[]');
    return Array.isArray(parsed) ? parsed as Product[] : [];
  } catch { return []; }
}
