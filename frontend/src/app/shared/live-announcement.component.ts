import { Component, input } from '@angular/core';

export type AnnouncementPriority = 'polite' | 'assertive';

@Component({
  selector: 'music-live-announcement',
  standalone: true,
  template: `
    <p
      class="sr-only"
      [attr.aria-live]="priority()"
      [attr.role]="priority() === 'assertive' ? 'alert' : 'status'"
      aria-atomic="true"
    >
      {{ message() }}
    </p>
  `,
})
export class LiveAnnouncementComponent {
  readonly message = input('');
  readonly priority = input<AnnouncementPriority>('polite');
}
