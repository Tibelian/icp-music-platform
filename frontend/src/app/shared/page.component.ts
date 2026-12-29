import { Component, Input } from '@angular/core';

@Component({
  selector: 'music-page',
  standalone: true,
  template: `
    <section class="hero min-h-[calc(100vh-4rem)]">
      <div class="hero-content w-full max-w-5xl items-start text-left">
        <div>
          <span class="badge badge-primary badge-outline mb-4">ICP MUSIC PLATFORM</span>
          <h1 class="max-w-3xl text-5xl font-bold md:text-7xl">{{ title }}</h1>
          <p class="mt-6 max-w-2xl text-lg text-base-content/70">{{ description }}</p>
        </div>
      </div>
    </section>
  `,
})
export class PageComponent {
  @Input() title = 'ICP Music Platform';
  @Input() description = 'Scaffold inicial de la plataforma musical.';
}
