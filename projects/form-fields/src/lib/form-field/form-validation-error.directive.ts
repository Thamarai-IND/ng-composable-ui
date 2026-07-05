import { Directive } from '@angular/core';
import { NgpError } from 'ng-primitives/form-field';

/**
 * Adapter directive that maps this library's validation marker attribute
 * to `ng-primitives` error state handling.
 *
 * Use case:
 * - Declare multiple messages with different validators (required, email, minlength).
 * - CSS can then reveal only the first failed message for cleaner UX.
 */
@Directive({
  selector: '[beonFlFormValidationError]',
  standalone: true,
  // `validator` input is forwarded to `ngpErrorValidator` so templates stay library-centric.
  hostDirectives: [{ directive: NgpError, inputs: ['id', 'ngpErrorValidator: validator'] }],
})
export class BeonFlFormValidationErrorDirective {}
