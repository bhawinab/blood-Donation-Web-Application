import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `
    <footer class="footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <mat-icon>water_drop</mat-icon>
          <span>BloodLink</span>
        </div>
        <p class="footer-tagline">Connecting donors with those in need — in real time.</p>
        <p class="footer-copy">© {{ year }} BloodLink. Built for humanity.</p>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background: var(--color-surface);
      border-top: 1px solid var(--color-border);
      padding: 2rem;
      text-align: center;
    }
    .footer-inner { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
    .footer-brand {
      display: flex; align-items: center; gap: 8px;
      font-family: var(--font-heading); font-weight: 700; font-size: 1.1rem;
      mat-icon { color: var(--color-primary); }
    }
    .footer-tagline { color: var(--color-text-muted); font-size: 0.85rem; }
    .footer-copy    { color: var(--color-text-subtle); font-size: 0.8rem; }
  `]
})
export class FooterComponent {
  year = new Date().getFullYear();
}
