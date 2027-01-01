import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-stats-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="border-y border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 py-4">
      <div class="container-app">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          @for (s of stats; track s.label) {
            <div>
              <p class="text-2xl font-extrabold text-slate-800 dark:text-white">{{ s.value }}</p>
              <p class="text-xs text-slate-400 mt-0.5">{{ s.label }}</p>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class StatsBarComponent {
  // Every figure here must be checkable in the codebase. "50,000+ Resumes
  // Created" used to lead this row; it was hardcoded, backed by no counter or
  // API, so it was replaced rather than restyled.
  //   77  — RESUME_TEMPLATES length (resume-builder/data/resume-templates.data.ts)
  //   38  — TOOLS length (core/models/tool.model.ts)
  //   ₹299 — PLAN_PRICES.yearly.display (resume-builder/data/plan-features.ts).
  //          Quotes the YEARLY price after the 2026-12-31 reprice: at ₹299 it
  //          is both the cheapest way to hold Pro for a year (₹588 monthly)
  //          and the plan we want to lead with, so "from ₹49/mo" would now
  //          understate the offer rather than flatter it.
  //   2 h — FILE_EXPIRY_HOURS, swept hourly by the backend cleanup cron
  readonly stats = [
    { value: '77', label: 'Resume Templates' },
    { value: '38', label: 'File Converter Tools' },
    { value: '₹299/yr', label: 'Full Pro Access' },
    { value: '2 hrs', label: 'Until Files Auto-Delete' },
  ];
}
