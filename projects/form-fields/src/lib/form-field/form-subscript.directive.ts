import { Directive } from '@angular/core';

/**
 * Container for subscript content below a control.
 *
 * Use case:
 * - Hosts assistive text and validation text in a predictable grid area.
 * - Keeps layout stable so the field height does not jump when messages appear.
 */
@Directive({
  selector: '[beonFlFormSubscript]',
  standalone: true,
})
export class BeonFlFormSubscriptDirective {}
