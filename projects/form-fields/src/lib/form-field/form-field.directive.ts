import {
  AfterViewInit,
  Directive,
  ElementRef,
  OnDestroy,
  Renderer2,
  inject,
} from '@angular/core';
import { NgpFormField } from 'ng-primitives/form-field';

// Inline SVG used for invalid-state indicator shown on the end rail.
const FORM_ERROR_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" fill="none" aria-hidden="true">
<path d="M30 2C35.5378 2 40.9511 3.64218 45.5557 6.71875C50.1602 9.79543 53.7489 14.1688 55.8682 19.2852C57.9874 24.4015 58.5423 30.0315 57.4619 35.4629C56.3815 40.8942 53.7146 45.883 49.7988 49.7988C45.883 53.7146 40.8942 56.3815 35.4629 57.4619C30.0315 58.5423 24.4015 57.9874 19.2852 55.8682C14.1688 53.7489 9.79543 50.1602 6.71875 45.5557C3.64218 40.9511 2 35.5378 2 30C2 22.5739 4.95015 15.4522 10.2012 10.2012C15.4522 4.95015 22.5739 2 30 2ZM30 41.2002C28.4536 41.2002 27.2002 42.4536 27.2002 44C27.2002 45.5464 28.4536 46.7998 30 46.7998C31.5464 46.7998 32.7998 45.5464 32.7998 44C32.7998 42.4536 31.5464 41.2002 30 41.2002ZM30 13.2002C28.4536 13.2002 27.2002 14.4536 27.2002 16V36.1514C27.2002 37.6978 28.4536 38.9512 30 38.9512C31.5464 38.9512 32.7998 37.6978 32.7998 36.1514V16C32.7998 14.4536 31.5464 13.2002 30 13.2002Z" fill="var(--iconError)"/>
</svg>`;

/**
 * Root directive for each composable form field container.
 *
 * Implementation summary:
 * - Wraps `NgpFormField` behavior from ng-primitives.
 * - Creates a right-side "end rail" container inside the host field.
 * - Shows/hides an error icon based on control state attributes.
 * - Allows child directives (e.g., secret-toggle CTA) to register custom rail items.
 * - Writes rail width to a CSS variable so control padding adapts automatically.
 *
 * Use case:
 * - Attach to the field wrapper (`div`) that contains label, control, and subscript.
 */
@Directive({
  selector: '[beonFlFormField]',
  standalone: true,
  // Integrates base field semantics (label/control/error relationships).
  hostDirectives: [NgpFormField],
})
export class BeonFlFormFieldDirective implements AfterViewInit, OnDestroy {
  // Host element where internal rail UI is mounted.
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  // Renderer2 keeps DOM manipulation platform-safe and Angular-friendly.
  private readonly renderer = inject(Renderer2);

  // First control found inside the field, used for state tracking.
  private controlEl: HTMLInputElement | HTMLTextAreaElement | null = null;
  // End rail root element rendered inside host.
  private railEl: HTMLElement | null = null;
  // Error icon element inside the rail.
  private iconHostEl: HTMLElement | null = null;
  // Holds externally registered rail nodes (e.g., Show/Hide secret toggle button).
  private readonly customRailElements = new Set<HTMLElement>();
  // Tracks rail width changes so input padding can stay aligned.
  private resizeObserver?: ResizeObserver;
  // Tracks control attribute state changes (touched/invalid).
  private controlStateObserver?: MutationObserver;

  ngAfterViewInit(): void {
    const host = this.hostRef.nativeElement;
    // Supports both input and textarea as valid form controls.
    this.controlEl = host.querySelector('input[beonFlFormControl], textarea[beonFlFormControl]');

    // Without a control, rail features are irrelevant.
    if (!this.controlEl) {
      return;
    }

    // Build and start reactive rail behavior.
    this.createEndRail(host);
    this.observeRailSize();
    this.observeControlState();
    this.updateEndRailState();
  }

  ngOnDestroy(): void {
    // Stop observers and drop references when host is removed.
    this.resizeObserver?.disconnect();
    this.controlStateObserver?.disconnect();
    this.customRailElements.clear();
  }

  /**
   * Allows cooperating directives to inject a custom item into the end rail.
   *
   * Returns a handle that callers must invoke on destroy to unregister safely.
   */
  public registerEndRailElement(element: HTMLElement): { destroy: () => void } | null {
    if (!this.railEl || !this.iconHostEl) {
      return null;
    }

    // Insert custom element before icon so icon remains right-most by default.
    this.renderer.insertBefore(this.railEl, element, this.iconHostEl);
    this.customRailElements.add(element);

    this.updateEndRailState();

    return {
      destroy: () => {
        if (this.railEl && this.customRailElements.has(element)) {
          this.renderer.removeChild(this.railEl, element);
          this.customRailElements.delete(element);
        }
        this.updateEndRailState();
      },
    };
  }

  private createEndRail(host: HTMLElement): void {
    // Rail wraps all trailing visual affordances (CTA + error icon).
    this.railEl = this.renderer.createElement('div');
    this.renderer.addClass(this.railEl, 'beon-fl-form-end-rail');
    // Hidden until at least one rail item needs to be shown.
    this.renderer.setStyle(this.railEl, 'display', 'none');
    this.renderer.appendChild(host, this.railEl);

    // Error icon is always present in DOM but visibility is state-controlled.
    const iconHost = this.renderer.createElement('span');
    this.renderer.addClass(iconHost, 'beon-fl-form-end-rail-icon');
    this.renderer.setAttribute(iconHost, 'aria-hidden', 'true');
    this.renderer.setProperty(iconHost, 'innerHTML', FORM_ERROR_ICON_SVG);
    this.renderer.appendChild(this.railEl, iconHost);
    this.iconHostEl = iconHost;
  }

  private observeRailSize(): void {
    if (!this.railEl) {
      return;
    }

    // Whenever rail width changes (icon/CTA toggles), update input right padding variable.
    this.resizeObserver = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width ?? 0;
      this.setEndRailWidth(width);
    });
    this.resizeObserver.observe(this.railEl);
  }

  private observeControlState(): void {
    if (!this.controlEl) {
      return;
    }

    // React to data attributes written by control/error directives.
    this.controlStateObserver = new MutationObserver(() => {
      this.updateEndRailState();
    });

    this.controlStateObserver.observe(this.controlEl, {
      attributes: true,
      attributeFilter: ['data-touched', 'data-invalid'],
    });
  }

  private updateEndRailState(): void {
    if (!this.controlEl || !this.railEl || !this.iconHostEl) {
      return;
    }

    // Error icon appears only after touch + invalid, matching common validation UX.
    const shouldShowErrorIcon =
      this.controlEl.hasAttribute('data-touched') && this.controlEl.hasAttribute('data-invalid');
    // Rail can still be visible if any custom rail control exists.
    const hasCustomRailElements = this.customRailElements.size > 0;
    const shouldShowRail = shouldShowErrorIcon || hasCustomRailElements;

    this.renderer.setStyle(this.railEl, 'display', shouldShowRail ? 'inline-flex' : 'none');
    this.renderer.setStyle(this.iconHostEl, 'display', shouldShowErrorIcon ? 'flex' : 'none');

    if (shouldShowRail) {
      const width = this.railEl.getBoundingClientRect().width;
      this.setEndRailWidth(width);
      return;
    }

    this.setEndRailWidth(0);
  }

  private setEndRailWidth(width: number): void {
    // CSS variable consumed by control styles to reserve right-side space.
    this.renderer.setStyle(
      this.hostRef.nativeElement,
      '--beon-fl-end-rail-width',
      `${Math.max(0, Math.round(width))}px`,
    );
  }
}
