import { AfterViewInit, Directive, Input, OnDestroy, OnInit, Renderer2, inject, signal } from '@angular/core';
import { NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import { BeonFlFormFieldDirective } from './form-field.directive';

/**
 * Adds a Show/Hide CTA to password-like controls and toggles the input `type`.
 *
 * Implementation summary:
 * - Maintains current type as a signal for host attribute binding.
 * - Registers a CTA button into the parent field's end rail.
 * - Hides CTA and forces masked mode while control is disabled.
 * - Observes form-control status changes to keep disabled behavior in sync.
 *
 * Use case:
 * - Attach to `input[beonFlFormControl]` for password fields that need reveal/hide.
 */
@Directive({
  selector: 'input[beonFlFormControl][beonFlFormControlSecretToggle]',
  standalone: true,
  host: {
    // Keep native input type driven by reactive signal state.
    '[attr.type]': 'type()',
  },
})
export class BeonFlFormControlSecretToggleDirective implements OnInit, AfterViewInit, OnDestroy {
  // Renderer is used because button is created/attached dynamically.
  private readonly renderer = inject(Renderer2);
  // Optional control lets this directive react to disabled state.
  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  // Parent form field provides end-rail registration API.
  private readonly formFieldDirective = inject(BeonFlFormFieldDirective, {
    host: true,
    optional: true,
  });

  // Base type when secret is currently revealed (e.g., "text", "email").
  @Input() baseType = 'text';
  // CTA label when value is masked.
  @Input() beonFlSecretToggleShowText = 'Show';
  // CTA label when value is revealed.
  @Input() beonFlSecretToggleHideText = 'Hide';

  // Default state is masked.
  readonly type = signal('password');
  // Handle returned by form field to unregister button from rail.
  private railRegistrationHandle: { destroy: () => void } | null = null;
  // Dynamically created CTA element.
  private railButtonEl: HTMLButtonElement | null = null;
  // Listener disposer returned by Renderer2.listen.
  private railButtonClickUnlisten?: () => void;
  // Cached disabled state to avoid unnecessary work.
  private isDisabled = false;
  // Tracks control status subscriptions.
  private statusChangesSubscription?: Subscription;

  ngOnInit(): void {
    // Mirror initial form control disabled state.
    this.isDisabled = this.ngControl?.control?.disabled ?? false;
    this.subscribeToStatusChanges();

    // If not inside form field wrapper, CTA rail cannot be attached.
    if (!this.formFieldDirective) {
      return;
    }

    // Build CTA button once and reuse while toggling attachment.
    this.railButtonEl = this.renderer.createElement('button');
    this.renderer.addClass(this.railButtonEl, 'beon-fl-form-end-rail-cta');
    this.renderer.setAttribute(this.railButtonEl, 'type', 'button');

    this.syncButtonState();
  }

  ngAfterViewInit(): void {
    // Defer once so parent field rail is guaranteed to be ready.
    queueMicrotask(() => {
      this.syncButtonState();
    });
  }

  ngOnDestroy(): void {
    // Cleanup to avoid leaked subscriptions/listeners when control is destroyed.
    this.statusChangesSubscription?.unsubscribe();
    this.detachRailButton();
    this.railButtonEl = null;
  }

  private toggleSecret(): void {
    // Disabled controls must not toggle visibility.
    if (this.isDisabled) {
      return;
    }

    const isSecretActive = this.type() === 'password';
    // Toggle between masked password and configured reveal type.
    const nextType = isSecretActive ? this.resolveBaseType() : 'password';

    this.type.set(nextType);
    this.syncButtonState();
  }

  private syncButtonState(): void {
    if (!this.railButtonEl) {
      return;
    }

    if (this.isDisabled) {
      // Keep disabled controls masked and remove CTA from rail.
      this.forceMaskedMode();
      this.detachRailButton();
      return;
    }

    // Ensure CTA is present while enabled.
    this.attachRailButton();
    if (!this.railRegistrationHandle) {
      return;
    }

    // Label reflects current mode: "Show" when masked, "Hide" when revealed.
    const isSecretActive = this.type() === 'password';
    const label = isSecretActive ? this.beonFlSecretToggleShowText : this.beonFlSecretToggleHideText;

    this.railButtonEl.textContent = label;
  }

  private forceMaskedMode(): void {
    // Security-first fallback mode.
    this.type.set('password');
  }

  private subscribeToStatusChanges(): void {
    const control = this.ngControl?.control;
    if (!control?.statusChanges) {
      return;
    }

    this.statusChangesSubscription = control.statusChanges.subscribe(() => {
      const nextDisabledState = control.disabled;
      // Skip no-op transitions.
      if (nextDisabledState === this.isDisabled) {
        return;
      }

      this.isDisabled = nextDisabledState;
      if (nextDisabledState) {
        // On disable, hide CTA and force masked value.
        this.forceMaskedMode();
        this.detachRailButton();
        return;
      }

      // On enable, rebuild CTA state from current mode.
      this.syncButtonState();
    });
  }

  private resolveBaseType(): string {
    // Normalize input so templates can pass values with extra spaces/casing.
    const normalized = this.baseType.trim().toLowerCase();
    // Never reveal as password; fallback to text.
    if (!normalized || normalized === 'password') {
      return 'text';
    }

    return normalized;
  }

  private attachRailButton(): void {
    if (!this.formFieldDirective || !this.railButtonEl || this.railRegistrationHandle) {
      return;
    }

    // Register button in parent rail and wire click once.
    this.railRegistrationHandle = this.formFieldDirective.registerEndRailElement(this.railButtonEl);
    if (this.railRegistrationHandle && !this.railButtonClickUnlisten) {
      this.railButtonClickUnlisten = this.renderer.listen(this.railButtonEl, 'click', () => {
        this.toggleSecret();
      });
    }
  }

  private detachRailButton(): void {
    // Remove listeners and unregister rail item safely.
    this.railButtonClickUnlisten?.();
    this.railButtonClickUnlisten = undefined;
    this.railRegistrationHandle?.destroy();
    this.railRegistrationHandle = null;
  }
}
