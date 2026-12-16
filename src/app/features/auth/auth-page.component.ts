import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AuthService, apiErrorMessage } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/commerce.models';

type AuthMode = 'login' | 'buyer-register' | 'seller-register';

@Component({
  selector: 'app-auth-page', standalone: true, imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.css',
})
export class AuthPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly routeData = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly mode = computed(() => (this.routeData()['mode'] as AuthMode) ?? 'login');
  readonly roleLocked = computed(() => ['buyer', 'seller', 'admin'].includes(String(this.routeData()['role'] ?? '')));
  readonly selectedRole = signal<UserRole>('buyer');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly registrationSuccess = signal('');
  readonly form = this.fb.nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  constructor() {
    effect(() => {
      const mode = this.mode();
      const routeRole = this.routeData()['role'];
      if (mode === 'login' && (routeRole === 'buyer' || routeRole === 'seller' || routeRole === 'admin')) {
        this.selectedRole.set(routeRole);
      }
      const registering = mode.includes('register');
      this.form.controls.name.setValidators(registering ? Validators.required : null);
      this.form.controls.password.setValidators(registering
        ? [Validators.required, Validators.minLength(8), Validators.maxLength(128)]
        : Validators.required);
      this.form.controls.name.updateValueAndValidity({ emitEvent: false });
      this.form.controls.password.updateValueAndValidity({ emitEvent: false });
      this.registrationSuccess.set('');
      this.error.set('');
    });
  }

  roleLabel(): string { return this.mode() === 'seller-register' ? 'Seller account' : this.mode() === 'buyer-register' ? 'Your Morrow account' : `${this.selectedRole()[0].toUpperCase()}${this.selectedRole().slice(1)} sign in`; }
  title(): string { return this.mode() === 'seller-register' ? 'Register as a seller.' : this.mode() === 'buyer-register' ? 'Join Morrow.' : 'Good to see you.'; }
  subtitle(): string { return this.mode() === 'seller-register' ? 'Create your seller account to set up a shop and share your products.' : this.mode() === 'buyer-register' ? 'Create your account and start discovering.' : 'Sign in to continue to your Morrow account.'; }
  submitLabel(): string { return this.mode() === 'seller-register' ? 'Apply as a seller' : this.mode() === 'buyer-register' ? 'Create account' : 'Sign in'; }
  selectRole(event: Event): void { this.selectedRole.set((event.target as HTMLSelectElement).value as UserRole); }

  fieldError(name: 'name' | 'email' | 'password'): string {
    const control = this.form.controls[name];
    if (!control.touched) return '';
    if (control.hasError('required')) return 'This field is required.';
    if (control.hasError('email')) return 'Enter a valid email address.';
    if (control.hasError('minlength')) return 'Use at least 8 characters.';
    if (control.hasError('maxlength')) return 'Use 128 characters or fewer.';
    return '';
  }

  submit(): void {
    if (this.busy() || this.form.invalid) { this.form.markAllAsTouched(); return; }
    const mode = this.mode();
    const role: UserRole = mode === 'login' ? this.selectedRole() : mode === 'seller-register' ? 'seller' : 'buyer';
    const values = this.form.getRawValue();
    this.busy.set(true); this.error.set('');
    const request = mode.includes('register')
      ? this.auth.register(role === 'seller' ? 'seller' : 'buyer', { name: values.name.trim(), email: values.email.trim(), password: values.password })
      : this.auth.login(role, { email: values.email.trim(), password: values.password });
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        if (mode.includes('register')) {
          this.registrationSuccess.set(role === 'seller'
            ? 'Your seller application has been submitted. Sign in after admin approval.'
            : 'Your account is ready. You can sign in now.');
          return;
        }
        // The API response is authoritative about the account's real role.
        // The role picker only chooses the login flow and can be left on its
        // default value, which previously sent admins to the buyer shop.
        const accountRole = this.auth.user()?.role ?? role;
        const destination = accountRole === 'seller' ? '/seller/dashboard' : accountRole === 'admin' ? '/admin/dashboard' : '/shop';
        void this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('returnUrl') ?? destination);
      },
      error: error => this.error.set(apiErrorMessage(error))
    });
  }
}
