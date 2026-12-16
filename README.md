# Morrow — E-commerce frontend

Responsive Angular 20 storefront and role-based workspace UI for buyer, seller, and admin flows.

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:4200`. The API base URL is configured in `src/environments/environment.ts` and `src/environments/environment.prod.ts`. Do not put credentials or JWTs in environment files.

## Implemented screens

- Buyer: product discovery/search/category filtering, product details, local cart and wishlist, checkout form, order history screen, and profile screen.
- Seller: login/register screens, dashboard, scoped product list when seller IDs are present, product creation with category lookup, optional public image URL, and moderation confirmation, seller profile, and order management screen.
- Admin: login screen, dashboard, category creation/catalogue, product moderation list, seller review screen, and order screen.
- Shared: standalone lazy routes, role guards, JWT bearer interceptor, responsive layout, loading/error/empty states, reactive form validation, session-scoped JWT storage, and local cart/wishlist storage.

## API configuration and current backend gaps

The project workspace did not include backend source or API documentation. The supplied live API was checked directly: categories return `data.categories`; products return `data.items` and `data.pagination`; validation errors contain an `errors` array of `{ field, message }`; and the API allows CORS from `http://localhost:4200`. Product list pagination uses the returned page metadata. At the time of verification, both the live category and product lists were empty.

Categories/products reads, buyer/seller/admin sign-in, buyer/seller registration, and seller product creation are wired. Registration sends the validated `name`, `email`, and `password` fields. Product creation sends `name`, `description`, `price`, `stock`, and the selected MongoDB `category` ID. The backend is expected to enforce seller approval and return errors for unauthorized/pending sellers. New products are confirmed as awaiting moderation.

The following cannot be safely integrated until the backend request/response contracts are supplied:

- Sign-in success response/JWT shape (the client accepts common token fields, but no valid account credentials were available to verify the successful response).
- Product file upload format. The seller form currently sends an optional public image URL as `images: [url]`; it does not upload local files.
- Order placement request body, payment fields, and idempotency requirements.
- Order history/detail/list routes for buyers, sellers, and admins.
- Seller list/read route and seller status update payload.
- Admin category edit/delete routes.
- Product approval payload/status values.
- Buyer/seller profile and address read/update routes.
- Product feed ownership fields needed to reliably scope “My products”.

The category creation form sends `{ name }` plus an optional `description`. The API base is configured in both environment files. Confirm the image URL array behavior against the backend before switching to local file upload.

## Build and tests

```bash
npm run build
npm test -- --watch=false --browsers=ChromeHeadless
```
