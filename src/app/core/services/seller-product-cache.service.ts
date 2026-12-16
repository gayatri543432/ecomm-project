import { Injectable } from '@angular/core';
import { CreateProductRequest, Product } from '../models/commerce.models';

@Injectable({ providedIn: 'root' })
export class SellerProductCacheService {
  remember(sellerId: string, request: CreateProductRequest, response: unknown): Product {
    const returned = findCreatedProduct(response);
    const product: Product = {
      _id: readString(returned, ['_id', 'id', 'productId']) ?? `local-${Date.now()}`,
      name: readString(returned, ['name']) ?? request.name,
      description: readString(returned, ['description']) ?? request.description,
      price: numberValue(returned?.['price'], request.price),
      stock: numberValue(returned?.['stock'], request.stock),
      category: typeof returned?.['category'] === 'string' ? returned['category'] : request.category,
      images: Array.isArray(returned?.['images']) ? returned['images'].filter((image): image is string => typeof image === 'string') : request.images,
      sellerId,
      approvalStatus: readString(returned, ['approvalStatus', 'status']) ?? 'pending'
    };

    const cached = this.get(sellerId).filter(item => item._id !== product._id);
    cached.unshift(product);
    try {
      sessionStorage.setItem(this.key(sellerId), JSON.stringify(cached));
    } catch {
      // The product was accepted by the API; session storage is only a display cache.
    }
    return product;
  }

  get(sellerId: string): Product[] {
    try {
      const saved = sessionStorage.getItem(this.key(sellerId));
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter(isProduct) : [];
    } catch {
      return [];
    }
  }

  private key(sellerId: string): string { return `ecomm.seller.products.${sellerId}`; }
}

function findCreatedProduct(value: unknown): Record<string, unknown> | null {
  if (!isRecord(value)) return null;
  if (readString(value, ['_id', 'id', 'productId'])) return value;
  for (const key of ['data', 'product', 'item']) {
    const nested = findCreatedProduct(value[key]);
    if (nested) return nested;
  }
  return null;
}

function readString(record: Record<string, unknown> | null, keys: string[]): string | null {
  for (const key of keys) {
    const value = record?.[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

function numberValue(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function isProduct(value: unknown): value is Product {
  return isRecord(value) && typeof value['_id'] === 'string' && typeof value['name'] === 'string';
}
