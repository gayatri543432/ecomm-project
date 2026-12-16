import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AddProductComponent } from './add-product.component';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

describe('AddProductComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddProductComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { isSellerApproved: () => true, user: () => null, logout: () => {} } }
      ]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads categories and submits the MongoDB category id with the validated product fields', () => {
    const fixture = TestBed.createComponent(AddProductComponent);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/categories`).flush([{ _id: 'category-42', name: 'Home goods' }]);

    const component = fixture.componentInstance;
    expect(component.categories()[0].name).toBe('Home goods');
    expect(component.form.valid).toBeFalse();
    component.form.setValue({
      name: 'Hand-thrown cup',
      description: 'A stoneware cup made by hand.',
      price: 24.5,
      stock: 3,
      category: 'category-42',
      imageUrl: ''
    });
    expect(component.form.valid).toBeTrue();

    component.submit();
    const request = http.expectOne(`${environment.apiBaseUrl}/products`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Hand-thrown cup',
      description: 'A stoneware cup made by hand.',
      price: 24.5,
      stock: 3,
      category: 'category-42'
    });
    request.flush({ success: true, message: 'Product submitted for review' });
    expect(component.success()).toBeTrue();
  });

  it('rejects non-positive price and fractional or negative stock', () => {
    const fixture = TestBed.createComponent(AddProductComponent);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/categories`).flush([{ _id: 'category-42', name: 'Home goods' }]);
    const form = fixture.componentInstance.form;
    form.setValue({ name: 'Cup', description: 'Cup', price: 0, stock: 1.5, category: 'category-42', imageUrl: '' });
    expect(form.valid).toBeFalse();
    form.controls.price.setValue(1);
    form.controls.stock.setValue(-1);
    expect(form.valid).toBeFalse();
  });

  it('sends an optional public image URL in the images array', () => {
    const fixture = TestBed.createComponent(AddProductComponent);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/categories`).flush([{ _id: 'category-42', name: 'Home goods' }]);
    const component = fixture.componentInstance;
    component.form.setValue({
      name: 'Hand-thrown cup', description: 'A stoneware cup.', price: 24.5, stock: 3,
      category: 'category-42', imageUrl: 'https://images.example.com/cup.jpg'
    });
    component.submit();
    const request = http.expectOne(`${environment.apiBaseUrl}/products`);
    expect(request.request.body.images).toEqual(['https://images.example.com/cup.jpg']);
    request.flush({ success: true });
  });

  it('shows category API errors instead of allowing a product submission', () => {
    const fixture = TestBed.createComponent(AddProductComponent);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/categories`).flush({ message: 'Categories are unavailable' }, { status: 503, statusText: 'Service Unavailable' });
    expect(fixture.componentInstance.categories()).toEqual([]);
    expect(fixture.componentInstance.categoryError()).toContain('Categories are unavailable');
  });
});
