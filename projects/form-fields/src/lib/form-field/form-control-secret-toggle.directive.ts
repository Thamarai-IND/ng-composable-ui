import { AfterViewInit, Directive, Input, OnDestroy, OnInit, Renderer2, inject, signal } from '@angular/core';
import { NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import { BeonFlFormFieldDirective } from './form-field.directive';

@Directive({
  selector: 'input[beonFlFormControl][beonFlFormControlSecretToggle]',
  standalone: true,
  host: {
    '[attr.type]': 'type()',
  },
})
export class BeonFlFormControlSecretToggleDirective implements OnInit, AfterViewInit, OnDestroy {
  private readonly renderer = inject(Renderer2);
  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  private readonly formFieldDirective = inject(BeonFlFormFieldDirective, {
    host: true,
    optional: true,
  });

  @Input() baseType = 'text';
  @Input() beonFlSecretToggleShowText = 'Show';
  @Input() beonFlSecretToggleHideText = 'Hide';

  readonly type = signal('password');
  private railRegistrationHandle: { destroy: () => void } | null = null;
  private railButtonEl: HTMLButtonElement | null = null;
  private railButtonClickUnlisten?: () => void;
  private isDisabled = false;
  private statusChangesSubscription?: Subscription;

  ngOnInit(): void {
    this.isDisabled = this.ngControl?.control?.disabled ?? false;
    this.subscribeToStatusChanges();

    if (!this.formFieldDirective) {
      return;
    }

    this.railButtonEl = this.renderer.createElement('button');
    this.renderer.addClass(this.railButtonEl, 'beon-fl-form-end-rail-cta');
    this.renderer.setAttribute(this.railButtonEl, 'type', 'button');

    this.syncButtonState();
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this.syncButtonState();
    });
  }

  ngOnDestroy(): void {
    this.statusChangesSubscription?.unsubscribe();
    this.detachRailButton();
    this.railButtonEl = null;
  }

  private toggleSecret(): void {
    if (this.isDisabled) {
      return;
    }

    const isSecretActive = this.type() === 'password';
    const nextType = isSecretActive ? this.resolveBaseType() : 'password';

    this.type.set(nextType);
    this.syncButtonState();
  }

  private syncButtonState(): void {
    if (!this.railButtonEl) {
      return;
    }

    if (this.isDisabled) {
      this.forceMaskedMode();
      this.detachRailButton();
      return;
    }

    this.attachRailButton();
    if (!this.railRegistrationHandle) {
      return;
    }

    const isSecretActive = this.type() === 'password';
    const label = isSecretActive ? this.beonFlSecretToggleShowText : this.beonFlSecretToggleHideText;

    this.railButtonEl.textContent = label;
  }

  private forceMaskedMode(): void {
    this.type.set('password');
  }

  private subscribeToStatusChanges(): void {
    const control = this.ngControl?.control;
    if (!control?.statusChanges) {
      return;
    }

    this.statusChangesSubscription = control.statusChanges.subscribe(() => {
      const nextDisabledState = control.disabled;
      if (nextDisabledState === this.isDisabled) {
        return;
      }

      this.isDisabled = nextDisabledState;
      if (nextDisabledState) {
        this.forceMaskedMode();
        this.detachRailButton();
        return;
      }

      this.syncButtonState();
    });
  }

  private resolveBaseType(): string {
    const normalized = this.baseType.trim().toLowerCase();
    if (!normalized || normalized === 'password') {
      return 'text';
    }

    return normalized;
  }

  private attachRailButton(): void {
    if (!this.formFieldDirective || !this.railButtonEl || this.railRegistrationHandle) {
      return;
    }

    this.railRegistrationHandle = this.formFieldDirective.registerEndRailElement(this.railButtonEl);
    if (this.railRegistrationHandle && !this.railButtonClickUnlisten) {
      this.railButtonClickUnlisten = this.renderer.listen(this.railButtonEl, 'click', () => {
        this.toggleSecret();
      });
    }
  }

  private detachRailButton(): void {
    this.railButtonClickUnlisten?.();
    this.railButtonClickUnlisten = undefined;
    this.railRegistrationHandle?.destroy();
    this.railRegistrationHandle = null;
  }
}
