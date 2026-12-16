import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/auth.guards';

export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'shop' },
  { path: 'shop', loadComponent: () => import('./features/buyer/shop-page.component').then(m => m.ShopPageComponent) },
  { path: 'product/:id', loadComponent: () => import('./features/buyer/product-page.component').then(m => m.ProductPageComponent) },
  { path: 'cart', loadComponent: () => import('./features/buyer/cart-page.component').then(m => m.CartPageComponent) },
  { path: 'checkout', canActivate: [roleGuard('buyer')], loadComponent: () => import('./features/buyer/checkout-page.component').then(m => m.CheckoutPageComponent) },
  { path: 'orders', canActivate: [roleGuard('buyer')], loadComponent: () => import('./features/buyer/orders-page.component').then(m => m.OrdersPageComponent) },
  { path: 'profile', canActivate: [roleGuard('buyer')], loadComponent: () => import('./features/buyer/profile-page.component').then(m => m.ProfilePageComponent) },
  { path: 'wishlist', canActivate: [roleGuard('buyer')], loadComponent: () => import('./features/buyer/wishlist-page.component').then(m => m.WishlistPageComponent) },
  { path: 'auth/login', loadComponent: () => import('./features/auth/auth-page.component').then(m => m.AuthPageComponent), data: { mode: 'login' } },
  { path: 'auth/register', loadComponent: () => import('./features/auth/auth-page.component').then(m => m.AuthPageComponent), data: { mode: 'buyer-register' } },
  { path: 'seller/login', loadComponent: () => import('./features/auth/auth-page.component').then(m => m.AuthPageComponent), data: { mode: 'login', role: 'seller' } },
  { path: 'seller/register', loadComponent: () => import('./features/auth/auth-page.component').then(m => m.AuthPageComponent), data: { mode: 'seller-register' } },
  { path: 'admin/login', loadComponent: () => import('./features/auth/auth-page.component').then(m => m.AuthPageComponent), data: { mode: 'login', role: 'admin' } },
  { path: 'seller/dashboard', canActivate: [roleGuard('seller')], loadComponent: () => import('./features/seller/seller-dashboard.component').then(m => m.SellerDashboardComponent) },
  { path: 'seller/products', canActivate: [roleGuard('seller')], loadComponent: () => import('./features/seller/seller-products.component').then(m => m.SellerProductsComponent) },
  { path: 'seller/products/new', canActivate: [roleGuard('seller')], loadComponent: () => import('./features/seller/add-product.component').then(m => m.AddProductComponent) },
  { path: 'seller/orders', canActivate: [roleGuard('seller')], loadComponent: () => import('./features/seller/seller-orders.component').then(m => m.SellerOrdersComponent) },
  { path: 'seller/profile', canActivate: [roleGuard('seller')], loadComponent: () => import('./features/seller/seller-profile.component').then(m => m.SellerProfileComponent) },
  { path: 'admin/dashboard', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/admin-dashboard.component').then(m => m.AdminDashboardComponent) },
  { path: 'admin/buyers', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/admin-buyers.component').then(m => m.AdminBuyersComponent) },
  { path: 'admin/categories', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/admin-categories.component').then(m => m.AdminCategoriesComponent) },
  { path: 'admin/sellers', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/admin-sellers.component').then(m => m.AdminSellersComponent) },
  { path: 'admin/products', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/admin-products.component').then(m => m.AdminProductsComponent) },
  { path: 'admin/orders', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/admin-orders.component').then(m => m.AdminOrdersComponent) },
  { path: '**', redirectTo: 'shop' }
];
