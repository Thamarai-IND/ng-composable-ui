import { Directive, ElementRef, HostBinding, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { NgControl } from '@angular/forms';
import { NgpFormControl } from 'ng-primitives/form-field';
import { Subscription } from 'rxjs';

/**
 * Enhances native input/textarea controls with form-field specific state attributes.
 *
 * Implementation summary:
 * - Bridges to `NgpFormControl` for shared form-field semantics.
 * - Tracks whether the element currently has a value.
 * - Exposes value-presence as `data-has-value` for floating-label CSS logic.
 *
 * Use case:
 * - Attach to controls inside `beonFlFormField` so labels shrink on typed/programmatic values.
 */
@Directive({
  selector: 'input[beonFlFormControl], textarea[beonFlFormControl]',
  standalone: true,
  // Forward selected bindings to ng-primitives while keeping a local directive API.
  hostDirectives: [{ directive: NgpFormControl, inputs: ['id', 'ngpFormControlDisabled: disabled'] }],
})
export class BeonFlFormControlDirective implements OnInit, OnDestroy {
  // Direct element access is needed to read current value synchronously.
  private readonly elementRef = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
  // Optional because template-driven/reactive form directives may not always be present.
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  // Exposed as an attribute so CSS selectors can react to "has user value" state.
  @HostBinding('attr.data-has-value')
  protected get dataHasValue(): string | null {
    return this.hasValue ? 'true' : null;
  }

  private hasValue = false;
  private valueChangesSub?: Subscription;

  ngOnInit(): void {
    // Initialize host state from initial DOM/control value.
    this.syncHasValueFromElement();

    // Keep state in sync for programmatic form updates (setValue/patchValue/reset).
    if (this.ngControl?.valueChanges) {
      this.valueChangesSub = this.ngControl.valueChanges.subscribe(() => {
        this.syncHasValueFromElement();
      });
    }
  }

  ngOnDestroy(): void {
    // Prevent memory leaks when host element is destroyed.
    this.valueChangesSub?.unsubscribe();
  }

  // Keep state in sync for direct user typing.
  @HostListener('input')
  protected onInput(): void {
    this.syncHasValueFromElement();
  }

  private syncHasValueFromElement(): void {
    // Empty string means "no value" for floating-label style behavior.
    this.hasValue = this.elementRef.nativeElement.value.length > 0;
  }
}
