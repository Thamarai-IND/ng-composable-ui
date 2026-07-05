import { Directive } from '@angular/core';
import { NgpError } from 'ng-primitives/form-field';

@Directive({
  selector: '[beonFlFormValidationError]',
  standalone: true,
  hostDirectives: [{ directive: NgpError, inputs: ['id', 'ngpErrorValidator: validator'] }],
})
export class BeonFlFormValidationErrorDirective {}
