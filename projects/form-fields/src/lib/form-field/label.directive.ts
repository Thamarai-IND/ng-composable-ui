import { Directive } from '@angular/core';
import { NgpLabel } from 'ng-primitives/form-field';

@Directive({
  selector: 'label[beonFlLabel], [beonFlLabel]',
  standalone: true,
  hostDirectives: [{ directive: NgpLabel, inputs: ['id'] }],
})
export class BeonFlLabelDirective {}
