import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  BeonFlFormFieldDirective,
  BeonFlFormControlDirective,
  BeonFlFormControlSecretToggleDirective,
  BeonFlLabelDirective,
  BeonFlFormValidationErrorDirective,
  BeonFlFormSubscriptDirective,
  BeonFlFormAssistiveTextDirective,
  BeonFlFormSubscriptEndDirective,
} from 'form-fields';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    BeonFlFormFieldDirective,
    BeonFlFormControlDirective,
    BeonFlFormControlSecretToggleDirective,
    BeonFlLabelDirective,
    BeonFlFormValidationErrorDirective,
    BeonFlFormSubscriptDirective,
    BeonFlFormAssistiveTextDirective,
    BeonFlFormSubscriptEndDirective,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  form = new FormGroup({
    name: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
    bio: new FormControl(''),
  });

  get name() {
    return this.form.get('name')!;
  }

  get email() {
    return this.form.get('email')!;
  }

  get password() {
    return this.form.get('password')!;
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
  }
}
