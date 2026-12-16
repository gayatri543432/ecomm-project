import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiErrorMessage, AuthService } from './auth.service';
import { CatalogService } from './catalog.service';
import { ProductFeed } from '../models/commerce.models';
import { environment } from '../../../environments/environment';

describe('backend contracts', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads the product items and pagination returned by the API', () => {
    let result: ProductFeed | undefined;
    TestBed.inject(CatalogService).productFeed().subscribe(value => result = value);
    http.expectOne(`${environment.apiBaseUrl}/products`).flush({
      success: true,
      message: 'Products fetched successfully',
      data: {
        items: [{ _id: 'product-1', name: 'Cup', price: 25, stock: 4, category: 'category-1' }],
        pagination: { page: 1, limit: 20, total: 1, pages: 1 }
      }
    });
    expect(result?.items[0]._id).toBe('product-1');
    expect(result?.pagination.total).toBe(1);
  });

  it('sends the validated registration fields to the documented route', () => {
    TestBed.inject(AuthService).register('buyer', { name: 'Sam Seller', email: 'sam@example.com', password: 'eightchars' }).subscribe();
    const request = http.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: 'Sam Seller', email: 'sam@example.com', password: 'eightchars' });
    request.flush({ success: true, message: 'Account created' });
  });

  it('creates an admin category using the entered name and optional description', () => {
    TestBed.inject(CatalogService).createCategory('Electronics').subscribe();
    const request = http.expectOne(`${environment.apiBaseUrl}/admin/categories`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: 'Electronics' });
    request.flush({ success: true, message: 'Category created' });
  });

  it('shows field messages from the API validation error array', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        success: false,
        message: 'Validation failed',
        errors: [
          { field: 'email', message: 'A valid email is required' },
          { field: 'password', message: 'Password is required' }
        ]
      }
    });
    expect(apiErrorMessage(error)).toBe('A valid email is required. Password is required');
  });
});
