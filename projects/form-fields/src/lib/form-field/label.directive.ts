import { Directive } from '@angular/core';
import { NgpLabel } from 'ng-primitives/form-field';

/**
 * Label directive for controls participating in this form-field system.
 *
 * Use case:
 * - Attach to `label` or any element that should act as the floating label.
 * - Delegates accessibility wiring (id/for association) to `ng-primitives` label behavior.
 */
@Directive({
  selector: 'label[beonFlLabel], [beonFlLabel]',
  standalone: true,
  // Pass-through for optional id binding while preserving wrapper API.
  hostDirectives: [{ directive: NgpLabel, inputs: ['id'] }],
})
export class BeonFlLabelDirective {}
