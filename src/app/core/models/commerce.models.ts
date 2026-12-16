export type UserRole = 'buyer' | 'seller' | 'admin';

export interface SessionUser {
  id?: string;
  name?: string;
  email?: string;
  role: UserRole;
  approved?: boolean;
  approvalStatus?: string;
}

export interface Category {
  _id: string;
  name: string;
  description?: string;
}

export interface Product {
  _id: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  category?: string | Category;
  images?: string[];
  approvalStatus?: string;
  status?: string;
  sellerId?: string;
}

export interface ProductPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ProductFeed {
  items: Product[];
  pagination: ProductPagination;
}

export interface CreateProductRequest {
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  images?: string[];
}

export interface Credentials {
  email: string;
  password: string;
}

export interface RegistrationRequest extends Credentials {
  name: string;
}

export interface ApiErrorBody {
  message?: string;
  error?: string | { message?: string };
  errors?: Record<string, string | string[]> | string[];
}
