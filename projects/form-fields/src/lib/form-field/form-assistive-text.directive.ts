import { Directive } from '@angular/core';

/**
 * Marks helper text rendered below a form control.
 *
 * Use case:
 * - Display guidance like "Use 8+ characters" when there is no validation error.
 * - This works with `beonFlFormSubscript` layout styling to reserve subscript space.
 */
@Directive({
  selector: '[beonFlFormAssistiveText]',
  standalone: true,
})
export class BeonFlFormAssistiveTextDirective {}
