import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Category, CreateProductRequest, Product, ProductFeed, ProductPagination } from '../models/commerce.models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(ApiService);

  categories(): Observable<Category[]> {
    return this.api.get<unknown>('/categories').pipe(map(unwrapCategories));
  }

  products(): Observable<Product[]> {
    return this.productFeed().pipe(map(feed => feed.items));
  }

  productFeed(page = 1, limit = 20): Observable<ProductFeed> {
    const query = page > 1 ? `?page=${page}&limit=${limit}` : '';
    return this.api.get<unknown>(`/products${query}`).pipe(map(response => ({
      items: unwrapProducts(response),
      pagination: unwrapPagination(response, page, limit)
    })));
  }

  createProduct(payload: CreateProductRequest): Observable<unknown> {
    return this.api.post<unknown>('/products', payload);
  }

  createCategory(name: string, description?: string): Observable<unknown> {
    const payload = description ? { name, description } : { name };
    return this.api.post<unknown>('/admin/categories', payload);
  }
}

function unwrapList(value: unknown, keys: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== 'object') return [];
  const record = value as Record<string, unknown>;
  for (const key of keys) if (Array.isArray(record[key])) return record[key] as unknown[];
  return unwrapList(record['data'], keys);
}

function unwrapCategories(value: unknown): Category[] {
  return unwrapList(value, ['categories']).filter(isRecord).map(item => ({
    _id: String(item['_id'] ?? item['id'] ?? ''),
    name: String(item['name'] ?? 'Unnamed category'),
    description: typeof item['description'] === 'string' ? item['description'] : undefined
  })).filter(category => !!category._id);
}

function unwrapProducts(value: unknown): Product[] {
  return unwrapList(value, ['products', 'items']).filter(isRecord).map(item => ({
    _id: String(item['_id'] ?? item['id'] ?? ''),
    name: String(item['name'] ?? 'Untitled product'),
    description: typeof item['description'] === 'string' ? item['description'] : undefined,
    price: Number(item['price'] ?? 0),
    stock: Number(item['stock'] ?? 0),
    category: typeof item['category'] === 'string' ? item['category'] : isRecord(item['category']) ? {
      _id: String(item['category']['_id'] ?? item['category']['id'] ?? ''),
      name: String(item['category']['name'] ?? 'Unnamed category')
    } : undefined,
    images: Array.isArray(item['images']) ? item['images'].filter((image): image is string => typeof image === 'string') : [],
    approvalStatus: typeof item['approvalStatus'] === 'string' ? item['approvalStatus'] : undefined,
    status: typeof item['status'] === 'string' ? item['status'] : undefined,
    sellerId: readSellerId(item)
  })).filter(product => !!product._id);
}

function unwrapPagination(value: unknown, defaultPage: number, defaultLimit: number): ProductPagination {
  let current: unknown = value;
  while (isRecord(current)) {
    const pagination = current['pagination'];
    if (isRecord(pagination)) {
      return {
        page: numberValue(pagination['page'], defaultPage),
        limit: numberValue(pagination['limit'], defaultLimit),
        total: numberValue(pagination['total'], 0),
        pages: numberValue(pagination['pages'], 0)
      };
    }
    current = current['data'];
  }
  return { page: defaultPage, limit: defaultLimit, total: 0, pages: 0 };
}

function numberValue(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readSellerId(item: Record<string, unknown>): string | undefined {
  const direct = item['sellerId'] ?? item['seller'];
  if (typeof direct === 'string' && direct) return direct;
  if (isRecord(direct)) {
    const id = direct['_id'] ?? direct['id'] ?? direct['sellerId'];
    if (typeof id === 'string' && id) return id;
  }
  const owner = item['owner'];
  if (isRecord(owner)) {
    const id = owner['_id'] ?? owner['id'];
    if (typeof id === 'string' && id) return id;
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}
