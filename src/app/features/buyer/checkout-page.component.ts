import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../shared/layout/app-shell.component';
import { CartService } from '../../core/services/cart.service';

@Component({ selector: 'app-checkout-page', standalone: true, imports: [AppShellComponent, CurrencyPipe, ReactiveFormsModule, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout-page.component.html',
  styleUrl: './checkout-page.component.css',
})
export class CheckoutPageComponent {
  protected readonly cart = inject(CartService);
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.nonNullable.group({ recipient: ['', Validators.required], address: ['', Validators.required], city: ['', Validators.required], postalCode: ['', Validators.required], phone: ['', Validators.required] });
}
