import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ResumeData } from '../../models/resume.model';
import {
  buildContactParts, formatDateRange, formatMonthYear,
  getCustomSection, getSectionKind, getVisibleSections,
} from '../shared/template-helpers';
import { RichTextComponent } from '../shared/rich-text.component';

@Component({
  selector: 'app-photo-sidebar-modern-template',
  standalone: true,
  imports: [CommonModule, RichTextComponent],
  templateUrl: './photo-sidebar-modern-template.component.html',
  styleUrls: ['../shared/print.css', './photo-sidebar-modern-template.component.css'],
})
export class PhotoSidebarModernTemplateComponent {
  readonly resume = input.required<ResumeData>();
  readonly contactParts = computed(() => buildContactParts(this.resume().personal));
  readonly visibleSections = computed(() => getVisibleSections(this.resume()));
  /** Full-height sidebar panel, painted on the page root rather than on the
   *  sidebar column — see the comment on `.ps-tpl` in the stylesheet. Built here
   *  rather than in CSS so it keeps using the exact same accent expression the
   *  sidebar used before, including its fallback. */
  readonly pagePanel = computed(() => {
    const accent = this.resume().design?.accentColor ?? '#0f4c81';
    return `linear-gradient(to right, ${accent} 0 36%, #ffffff 36% 100%)`;
  });
  sectionKind = getSectionKind;
  customSection = (section: string) => getCustomSection(this.resume(), section as any);
  dateRange = formatDateRange;
  monthYear = formatMonthYear;
}
