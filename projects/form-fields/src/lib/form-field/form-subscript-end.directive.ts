import { Directive } from '@angular/core';

/**
 * Marks trailing metadata placed at the end of the subscript row.
 *
 * Use case:
 * - Show right-aligned text such as a character counter (e.g. "0/200").
 * - Shares the same row as assistive/error content via subscript grid styles.
 */
@Directive({
  selector: '[beonFlFormSubscriptEnd]',
  standalone: true,
})
export class BeonFlFormSubscriptEndDirective {}
