import { Directive, ElementRef, HostBinding, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { NgControl } from '@angular/forms';
import { NgpFormControl } from 'ng-primitives/form-field';
import { Subscription } from 'rxjs';

@Directive({
  selector: 'input[beonFlFormControl], textarea[beonFlFormControl]',
  standalone: true,
  hostDirectives: [{ directive: NgpFormControl, inputs: ['id', 'ngpFormControlDisabled: disabled'] }],
})
export class BeonFlFormControlDirective implements OnInit, OnDestroy {
  private readonly elementRef = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  @HostBinding('attr.data-has-value')
  protected get dataHasValue(): string | null {
    return this.hasValue ? 'true' : null;
  }

  private hasValue = false;
  private valueChangesSub?: Subscription;

  ngOnInit(): void {
    this.syncHasValueFromElement();

    if (this.ngControl?.valueChanges) {
      this.valueChangesSub = this.ngControl.valueChanges.subscribe(() => {
        this.syncHasValueFromElement();
      });
    }
  }

  ngOnDestroy(): void {
    this.valueChangesSub?.unsubscribe();
  }

  @HostListener('input')
  protected onInput(): void {
    this.syncHasValueFromElement();
  }

  private syncHasValueFromElement(): void {
    this.hasValue = this.elementRef.nativeElement.value.length > 0;
  }
}
