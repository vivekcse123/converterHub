import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ResumeData } from '../../models/resume.model';
import {
  buildContactParts,
  formatDateRange,
  formatMonthYear,
  getCustomSection,
  getSectionKind,
  getVisibleSections,
} from '../shared/template-helpers';
import { RichTextComponent } from '../shared/rich-text.component';

@Component({
  selector: 'app-sidebar-accent-template',
  standalone: true,
  imports: [CommonModule, RichTextComponent],
  templateUrl: './sidebar-accent-template.component.html',
  styleUrls: ['../shared/print.css', './sidebar-accent-template.component.css'],
})
export class SidebarAccentTemplateComponent {
  readonly resume = input.required<ResumeData>();
  readonly contactParts = computed(() => buildContactParts(this.resume().personal));
  readonly visibleSections = computed(() => getVisibleSections(this.resume()));
  /** Full-height sidebar panel, painted on the page root rather than on the
   *  sidebar column — see the comment on `.sa-tpl` in the stylesheet. Built here
   *  rather than in CSS so it keeps using the exact same accent expression the
   *  sidebar used before, including its fallback. */
  readonly pagePanel = computed(() => {
    const accent = this.resume().design?.accentColor ?? '#1e293b';
    return `linear-gradient(to right, ${accent} 0 37%, #ffffff 37% 100%)`;
  });
  readonly initials = computed(() => {
    const name = this.resume().personal.fullName || 'U';
    return name.split(' ').slice(0, 2).map(w => w[0]).join('');
  });
  sectionKind = getSectionKind;
  customSection = (section: string) => getCustomSection(this.resume(), section as any);
  dateRange = formatDateRange;
  monthYear = formatMonthYear;
}
