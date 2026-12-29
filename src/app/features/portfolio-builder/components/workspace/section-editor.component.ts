import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { PANEL_STYLES, PanelScrollMemoryDirective } from './panel-scroll';
import { PortfolioStoreService } from '../../services/portfolio-store.service';
import {
  AchievementItem, BlogItem, CertificationItem, CustomItem, EducationItem,
  ExperienceItem, PortfolioSection, ProjectItem, ServiceItem, SkillGroup,
  SocialLinkItem, TestimonialItem, sectionMeta, uid,
} from '../../models/portfolio.model';
import { cfg } from '../../themes/shared/theme-helpers';
import {
  PfAddButtonComponent, PfImageComponent, PfItemComponent, PfSelectComponent,
  PfStringListComponent, PfSwitchComponent, PfTextComponent, PfTextareaComponent,
  moveInArray,
} from '../fields/fields';
import { AiAssistButtonComponent } from '../ai/ai-assist-button.component';

/**
 * The content form for whichever section is selected.
 *
 * One component rather than fifteen: every section is the same shape — a
 * heading override plus either flat fields or a repeatable list — and the
 * per-type difference is which fields appear. Fifteen components would have
 * duplicated the add/remove/reorder plumbing fifteen times.
 *
 * Writes go through two different store methods on purpose:
 * `updateSectionConfig` for typing (coalesced into one undo step per burst) and
 * `setSectionConfig` for structural edits (its own undo step).
 */
@Component({
  selector: 'app-section-editor',
  standalone: true,
  imports: [
    PfTextComponent, PfTextareaComponent, PfSelectComponent, PfSwitchComponent,
    PfImageComponent, PfItemComponent, PfStringListComponent, PfAddButtonComponent,
    AiAssistButtonComponent, PanelScrollMemoryDirective,],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PANEL_STYLES],
  host: { class: 'flex flex-col flex-1 min-h-0', 'data-pf-pane': 'content' },
  template: `
    @if (section(); as s) {
      <div class="flex flex-col flex-1 min-h-0">

        <!-- Header -->
        <div class="shrink-0 px-3.5 py-3 border-b border-slate-200 dark:border-slate-800">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="text-[11px] font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">Editing</p>
              <h2 class="text-[15px] font-bold text-slate-800 dark:text-slate-100 truncate">{{ meta(s).label }}</h2>
            </div>
            <button type="button" (click)="store.selectSection(null)"
                    class="shrink-0 text-[11.5px] font-semibold px-2.5 py-1.5 min-h-[30px] rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              Done
            </button>
          </div>
        </div>

        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain pf-scroll p-3.5 grid gap-4 content-start" pfScrollMemory="section-editor">

          <!-- Heading override — every section has one -->
          @if (s.type !== 'hero') {
            <pf-text label="Section heading" [value]="heading(s)"
                     [placeholder]="meta(s).label" [maxlength]="60"
                     hint="Leave blank to use the template's own wording."
                     (valueChange)="patch(s, { heading: $event })" />
          }

          @switch (s.type) {

            <!-- ══ Hero ══ -->
            @case ('hero') {
              <pf-text label="Your name" [value]="c.hero(s).headline" [maxlength]="100" [required]="true"
                       placeholder="e.g. Alex Rivera"
                       (valueChange)="patch(s, { headline: $event })" />

              <pf-textarea label="Headline / role" [value]="c.hero(s).subheadline" [rows]="3" [maxlength]="220"
                           placeholder="e.g. Product engineer building fast, accessible web products"
                           hint="One or two sentences. This is the first thing a recruiter reads."
                           (valueChange)="patch(s, { subheadline: $event })" />

              <pf-image label="Profile photo" [value]="c.hero(s).photoUrl" kind="avatar" shape="circle"
                        hint="A square photo works best. JPG, PNG or WebP, up to 8MB."
                        (valueChange)="patch(s, { photoUrl: $event })" />

              <pf-image label="Cover image (optional)" [value]="c.hero(s).coverUrl" kind="cover"
                        hint="Used by templates with a full-width hero band."
                        (valueChange)="patch(s, { coverUrl: $event })" />

              <pf-text label="Location" [value]="c.hero(s).locationLabel" [maxlength]="100"
                       placeholder="e.g. Bengaluru, India"
                       (valueChange)="patch(s, { locationLabel: $event })" />

              <pf-text label="Availability badge" [value]="c.hero(s).availability" [maxlength]="60"
                       placeholder="e.g. Available for new projects"
                       hint="Leave blank to hide the badge."
                       (valueChange)="patch(s, { availability: $event })" />

              <div class="grid gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Call to action</p>
                <pf-text label="Button label" [value]="c.hero(s).ctaLabel" [maxlength]="40"
                         placeholder="e.g. View my work" (valueChange)="patch(s, { ctaLabel: $event })" />
                <pf-text label="Button link" [value]="c.hero(s).ctaUrl" [maxlength]="300"
                         placeholder="#projects or https://…" (valueChange)="patch(s, { ctaUrl: $event })" />
                <pf-text label="Secondary button label" [value]="c.hero(s).secondaryCtaLabel" [maxlength]="40"
                         placeholder="e.g. Download CV" (valueChange)="patch(s, { secondaryCtaLabel: $event })" />
                <pf-text label="Secondary button link" [value]="c.hero(s).secondaryCtaUrl" [maxlength]="300"
                         placeholder="https://…" (valueChange)="patch(s, { secondaryCtaUrl: $event })" />
              </div>
            }

            <!-- ══ About ══ -->
            @case ('about') {
              <div>
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <span class="text-[12px] font-semibold text-slate-700 dark:text-slate-200">About you</span>
                  <app-ai-assist-button mode="generate-bio"
                                        [text]="c.about(s).body"
                                        [name]="displayName()"
                                        [role]="roleText()"
                                        [skills]="skillNames()"
                                        (result)="patch(s, { body: $event })" />
                </div>
                <pf-textarea [value]="c.about(s).body" [rows]="8" [maxlength]="2000"
                             placeholder="Who you are, what you do, and what you care about. Two or three short paragraphs."
                             hint="Blank lines become paragraph breaks on your site."
                             (valueChange)="patch(s, { body: $event })" />
              </div>

              <pf-string-list label="Quick facts" [items]="c.about(s).highlights"
                              placeholder="e.g. 8+ years shipping products" addLabel="Add a fact"
                              hint="Short, scannable credentials shown beside or under your bio."
                              (itemsChange)="set(s, { highlights: $event })" />

              <pf-image label="Side image (optional)" [value]="c.about(s).imageUrl" kind="cover"
                        hint="Shown by templates with a two-column about section."
                        (valueChange)="patch(s, { imageUrl: $event })" />
            }

            <!-- ══ Skills ══ -->
            @case ('skills') {
              @for (group of c.skills(s).groups; track group.id; let gi = $index) {
                <pf-item [title]="group.label" fallbackTitle="Skill group"
                         [first]="gi === 0" [last]="gi === c.skills(s).groups.length - 1"
                         (moveUp)="moveGroup(s, gi, -1)" (moveDown)="moveGroup(s, gi, 1)"
                         (remove)="removeGroup(s, gi)">
                  <pf-text label="Group name" [value]="group.label" [maxlength]="60"
                           placeholder="e.g. Frontend" (valueChange)="patchGroup(s, gi, { label: $event })" />
                  <pf-string-list label="Skills" [items]="skillNamesOf(group)"
                                  placeholder="e.g. TypeScript" addLabel="Add skill"
                                  (itemsChange)="setGroupSkills(s, gi, $event)" />
                </pf-item>
              }
              <pf-add-button label="Add skill group" (add)="addGroup(s)" />
            }

            <!-- ══ Experience ══ -->
            @case ('experience') {
              @for (item of c.experience(s).items; track item.id; let i = $index) {
                <pf-item [title]="item.role || item.company" fallbackTitle="New role"
                         [startOpen]="!item.role && !item.company"
                         [first]="i === 0" [last]="i === c.experience(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-text label="Job title" [value]="item.role" [maxlength]="120"
                           placeholder="e.g. Senior Engineer" (valueChange)="patchAt(s, i, { role: $event })" />
                  <pf-text label="Company" [value]="item.company" [maxlength]="120"
                           (valueChange)="patchAt(s, i, { company: $event })" />
                  <pf-text label="Location" [value]="item.location" [maxlength]="100"
                           placeholder="e.g. Remote" (valueChange)="patchAt(s, i, { location: $event })" />
                  <div class="grid grid-cols-2 gap-2.5">
                    <pf-text label="From" [value]="item.startDate" [maxlength]="40"
                             placeholder="Jan 2022" (valueChange)="patchAt(s, i, { startDate: $event })" />
                    <pf-text label="To" [value]="item.endDate" [maxlength]="40"
                             placeholder="Dec 2024" (valueChange)="patchAt(s, i, { endDate: $event })" />
                  </div>
                  <pf-switch label="I currently work here" [checked]="item.current"
                             hint="Shows “Present” instead of an end date."
                             (checkedChange)="patchAt(s, i, { current: $event })" />
                  <pf-string-list label="What you did" [items]="item.bullets"
                                  placeholder="e.g. Cut page load time by 40%" addLabel="Add a point"
                                  hint="Lead with the outcome, not the task."
                                  (itemsChange)="setAt(s, i, { bullets: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add a role" (add)="addExperience(s)" />
            }

            <!-- ══ Education ══ -->
            @case ('education') {
              @for (item of c.education(s).items; track i; let i = $index) {
                <pf-item [title]="item.degree || item.institution" fallbackTitle="New qualification"
                         [startOpen]="!item.degree && !item.institution"
                         [first]="i === 0" [last]="i === c.education(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-text label="Qualification" [value]="item.degree" [maxlength]="120"
                           placeholder="e.g. B.Tech" (valueChange)="patchAt(s, i, { degree: $event })" />
                  <pf-text label="Field of study" [value]="item.field" [maxlength]="120"
                           placeholder="e.g. Computer Science" (valueChange)="patchAt(s, i, { field: $event })" />
                  <pf-text label="Institution" [value]="item.institution" [maxlength]="160"
                           (valueChange)="patchAt(s, i, { institution: $event })" />
                  <div class="grid grid-cols-2 gap-2.5">
                    <pf-text label="From" [value]="item.startDate" [maxlength]="40" placeholder="2019"
                             (valueChange)="patchAt(s, i, { startDate: $event })" />
                    <pf-text label="To" [value]="item.endDate" [maxlength]="40" placeholder="2023"
                             (valueChange)="patchAt(s, i, { endDate: $event })" />
                  </div>
                  <pf-text label="Grade (optional)" [value]="item.grade" [maxlength]="80"
                           placeholder="e.g. First class" (valueChange)="patchAt(s, i, { grade: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add a qualification" (add)="addEducation(s)" />
            }

            <!-- ══ Projects ══ -->
            @case ('projects') {
              @for (item of c.projects(s).items; track i; let i = $index) {
                <pf-item [title]="item.title" fallbackTitle="New project"
                         [startOpen]="!item.title"
                         [first]="i === 0" [last]="i === c.projects(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-text label="Project name" [value]="item.title" [maxlength]="140" [required]="true"
                           (valueChange)="patchAt(s, i, { title: $event })" />
                  <div>
                    <div class="flex items-center justify-between gap-2 mb-1.5">
                      <span class="text-[12px] font-semibold text-slate-700 dark:text-slate-200">Description</span>
                      <app-ai-assist-button mode="generate-project"
                                            [title]="item.title"
                                            [techStack]="item.tags"
                                            [summary]="item.description"
                                            [text]="item.description"
                                            (result)="patchAt(s, i, { description: $event })" />
                    </div>
                    <pf-textarea [value]="item.description" [rows]="4" [maxlength]="1000"
                                 placeholder="What it is, who it was for, and what you built."
                                 (valueChange)="patchAt(s, i, { description: $event })" />
                  </div>
                  <pf-text label="Your role" [value]="item.role" [maxlength]="100"
                           placeholder="e.g. Lead engineer" (valueChange)="patchAt(s, i, { role: $event })" />
                  <pf-text label="Year" [value]="item.year" [maxlength]="20"
                           placeholder="e.g. 2024" (valueChange)="patchAt(s, i, { year: $event })" />
                  <pf-text label="Outcome" [value]="item.outcome" [maxlength]="160"
                           placeholder="e.g. Cut time-to-insight from 4 min to 20 s"
                           hint="The single result you're proudest of. Templates highlight this."
                           (valueChange)="patchAt(s, i, { outcome: $event })" />
                  <pf-image label="Project image" [value]="item.imageUrl" kind="cover"
                            (valueChange)="patchAt(s, i, { imageUrl: $event })" />
                  <pf-text label="Live URL" type="url" [value]="item.url" [maxlength]="300"
                           placeholder="https://…" (valueChange)="patchAt(s, i, { url: $event })" />
                  <pf-text label="Source / repo URL" type="url" [value]="item.githubUrl" [maxlength]="300"
                           placeholder="https://github.com/…" (valueChange)="patchAt(s, i, { githubUrl: $event })" />
                  <pf-string-list label="Tech / tags" [items]="item.tags"
                                  placeholder="e.g. TypeScript" addLabel="Add tag"
                                  (itemsChange)="setAt(s, i, { tags: $event })" />
                  <pf-switch label="Feature this project" [checked]="item.featured"
                             hint="Highlighted by templates that support pinning."
                             (checkedChange)="patchAt(s, i, { featured: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add a project" (add)="addProject(s)" />
            }

            <!-- ══ Services ══ -->
            @case ('services') {
              @for (item of c.services(s).items; track i; let i = $index) {
                <pf-item [title]="item.title" fallbackTitle="New service"
                         [startOpen]="!item.title"
                         [first]="i === 0" [last]="i === c.services(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-text label="Service name" [value]="item.title" [maxlength]="120"
                           placeholder="e.g. Frontend architecture review"
                           (valueChange)="patchAt(s, i, { title: $event })" />
                  <pf-textarea label="What it covers" [value]="item.description" [rows]="3" [maxlength]="600"
                               (valueChange)="patchAt(s, i, { description: $event })" />
                  <pf-string-list label="What's included" [items]="item.bullets"
                                  placeholder="e.g. Written report and walkthrough" addLabel="Add an item"
                                  (itemsChange)="setAt(s, i, { bullets: $event })" />
                  <pf-text label="Price" [value]="item.priceFrom" [maxlength]="60"
                           placeholder="e.g. From ₹45,000 or On request"
                           hint="Leave blank to hide pricing."
                           (valueChange)="patchAt(s, i, { priceFrom: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add a service" (add)="addService(s)" />
            }

            <!-- ══ Achievements ══ -->
            @case ('achievements') {
              @for (item of c.achievements(s).items; track i; let i = $index) {
                <pf-item [title]="item.title" fallbackTitle="New achievement"
                         [startOpen]="!item.title"
                         [first]="i === 0" [last]="i === c.achievements(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-text label="Title" [value]="item.title" [maxlength]="140"
                           placeholder="e.g. Engineering Excellence Award"
                           (valueChange)="patchAt(s, i, { title: $event })" />
                  <pf-text label="Awarded by" [value]="item.issuer" [maxlength]="140"
                           (valueChange)="patchAt(s, i, { issuer: $event })" />
                  <pf-text label="Date" [value]="item.date" [maxlength]="40" placeholder="e.g. 2024"
                           (valueChange)="patchAt(s, i, { date: $event })" />
                  <pf-textarea label="Details (optional)" [value]="item.description" [rows]="3" [maxlength]="500"
                               (valueChange)="patchAt(s, i, { description: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add an achievement" (add)="addAchievement(s)" />
            }

            <!-- ══ Certifications ══ -->
            @case ('certifications') {
              @for (item of c.certifications(s).items; track i; let i = $index) {
                <pf-item [title]="item.name" fallbackTitle="New certification"
                         [startOpen]="!item.name"
                         [first]="i === 0" [last]="i === c.certifications(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-text label="Certification" [value]="item.name" [maxlength]="180"
                           placeholder="e.g. AWS Solutions Architect"
                           (valueChange)="patchAt(s, i, { name: $event })" />
                  <pf-text label="Issued by" [value]="item.issuer" [maxlength]="140"
                           (valueChange)="patchAt(s, i, { issuer: $event })" />
                  <pf-text label="Issued" [value]="item.issueDate" [maxlength]="40" placeholder="e.g. Mar 2023"
                           (valueChange)="patchAt(s, i, { issueDate: $event })" />
                  <pf-text label="Credential ID" [value]="item.credentialId" [maxlength]="120"
                           (valueChange)="patchAt(s, i, { credentialId: $event })" />
                  <pf-text label="Verification link" type="url" [value]="item.credentialUrl" [maxlength]="300"
                           placeholder="https://…" (valueChange)="patchAt(s, i, { credentialUrl: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add a certification" (add)="addCertification(s)" />
            }

            <!-- ══ Testimonials ══ -->
            @case ('testimonials') {
              <p class="text-[11.5px] text-slate-500 dark:text-slate-400 -mt-1">
                Only add quotes people actually gave you — a published portfolio with invented
                testimonials is worse than one with none.
              </p>
              @for (item of c.testimonials(s).items; track i; let i = $index) {
                <pf-item [title]="item.author" fallbackTitle="New testimonial"
                         [startOpen]="!item.author"
                         [first]="i === 0" [last]="i === c.testimonials(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-textarea label="Quote" [value]="item.quote" [rows]="4" [maxlength]="600"
                               (valueChange)="patchAt(s, i, { quote: $event })" />
                  <pf-text label="Name" [value]="item.author" [maxlength]="100"
                           (valueChange)="patchAt(s, i, { author: $event })" />
                  <pf-text label="Role / company" [value]="item.role" [maxlength]="140"
                           placeholder="e.g. Director of Engineering, Northwind"
                           (valueChange)="patchAt(s, i, { role: $event })" />
                  <pf-image label="Photo (optional)" [value]="item.avatarUrl" kind="avatar" shape="circle"
                            (valueChange)="patchAt(s, i, { avatarUrl: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add a testimonial" (add)="addTestimonial(s)" />
            }

            <!-- ══ Resume ══ -->
            @case ('resume') {
              <pf-textarea label="Intro text" [value]="c.resume(s).description" [rows]="3" [maxlength]="400"
                           placeholder="e.g. A two-page CV covering roles, stack and selected work."
                           (valueChange)="patch(s, { description: $event })" />
              <pf-image label="CV file" [value]="c.resume(s).fileUrl" kind="cover"
                        hint="Upload an image of your CV, or paste a link below for a PDF."
                        (valueChange)="patch(s, { fileUrl: $event })" />
              <pf-text label="Or link to your CV" type="url" [value]="c.resume(s).fileUrl" [maxlength]="300"
                       placeholder="https://…/my-cv.pdf"
                       (valueChange)="patch(s, { fileUrl: $event })" />
              <pf-text label="Button label" [value]="c.resume(s).buttonLabel" [maxlength]="40"
                       placeholder="Download CV" (valueChange)="patch(s, { buttonLabel: $event })" />
            }

            <!-- ══ Blog ══ -->
            @case ('blog') {
              @for (item of c.blog(s).items; track i; let i = $index) {
                <pf-item [title]="item.title" fallbackTitle="New article"
                         [startOpen]="!item.title"
                         [first]="i === 0" [last]="i === c.blog(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-text label="Title" [value]="item.title" [maxlength]="180"
                           (valueChange)="patchAt(s, i, { title: $event })" />
                  <pf-text label="Link" type="url" [value]="item.url" [maxlength]="300"
                           placeholder="https://…" (valueChange)="patchAt(s, i, { url: $event })" />
                  <pf-textarea label="Excerpt" [value]="item.excerpt" [rows]="3" [maxlength]="400"
                               (valueChange)="patchAt(s, i, { excerpt: $event })" />
                  <pf-text label="Date" [value]="item.date" [maxlength]="40" placeholder="e.g. Nov 2024"
                           (valueChange)="patchAt(s, i, { date: $event })" />
                  <pf-image label="Cover image" [value]="item.coverUrl" kind="cover"
                            (valueChange)="patchAt(s, i, { coverUrl: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add an article" (add)="addBlog(s)" />
            }

            <!-- ══ Contact ══ -->
            @case ('contact') {
              <pf-textarea label="Intro text" [value]="c.contact(s).intro" [rows]="3" [maxlength]="400"
                           placeholder="e.g. Tell me what you're building and I'll reply within two working days."
                           (valueChange)="patch(s, { intro: $event })" />

              <div class="grid gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">What to show</p>
                <pf-switch label="Email address" [checked]="c.contact(s).showEmail"
                           [hint]="store.portfolio()?.email ? '' : 'Add an email in Settings first.'"
                           (checkedChange)="patch(s, { showEmail: $event })" />
                <pf-switch label="Phone number" [checked]="c.contact(s).showPhone"
                           [hint]="store.portfolio()?.phone ? '' : 'Add a phone number in Settings first.'"
                           (checkedChange)="patch(s, { showPhone: $event })" />
                <pf-switch label="Location" [checked]="c.contact(s).showLocation"
                           (checkedChange)="patch(s, { showLocation: $event })" />
                <pf-switch label="Social links" [checked]="c.contact(s).showSocial"
                           (checkedChange)="patch(s, { showSocial: $event })" />
                <pf-switch label="Enquiry form" [checked]="c.contact(s).showForm"
                           hint="Messages are delivered to your account email."
                           (checkedChange)="patch(s, { showForm: $event })" />
              </div>

              <pf-text label="WhatsApp number" type="tel" [value]="c.contact(s).whatsapp" [maxlength]="30"
                       placeholder="e.g. +91 98765 43210"
                       hint="Adds a WhatsApp link. Leave blank to hide it."
                       (valueChange)="patch(s, { whatsapp: $event })" />

              <pf-text label="Form button label" [value]="c.contact(s).ctaLabel" [maxlength]="40"
                       placeholder="Send message" (valueChange)="patch(s, { ctaLabel: $event })" />
            }

            <!-- ══ Social ══ -->
            @case ('social') {
              <p class="text-[11.5px] text-slate-500 dark:text-slate-400 -mt-1">
                Your main profiles live in Settings. Add anything extra here.
              </p>
              @for (item of c.social(s).links; track i; let i = $index) {
                <pf-item [title]="item.label || item.platform" fallbackTitle="New link"
                         [startOpen]="!item.url"
                         [first]="i === 0" [last]="i === c.social(s).links.length - 1"
                         (moveUp)="moveLink(s, i, -1)" (moveDown)="moveLink(s, i, 1)" (remove)="removeLink(s, i)">
                  <pf-select label="Platform" [value]="item.platform" [options]="platformOptions"
                             (valueChange)="patchLink(s, i, { platform: $event })" />
                  <pf-text label="Label" [value]="item.label" [maxlength]="60"
                           placeholder="e.g. Dribbble" (valueChange)="patchLink(s, i, { label: $event })" />
                  <pf-text label="URL" type="url" [value]="item.url" [maxlength]="300"
                           placeholder="https://…" (valueChange)="patchLink(s, i, { url: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add a link" (add)="addLink(s)" />
            }

            <!-- ══ Custom ══ -->
            @case ('custom') {
              <pf-select label="Layout" [value]="c.custom(s).layout" [options]="customLayouts"
                         hint="Stats renders each entry's title as a large figure."
                         (valueChange)="patch(s, { layout: $event })" />
              <pf-textarea label="Text" [value]="c.custom(s).body" [rows]="6" [maxlength]="2000"
                           placeholder="Anything you want to say that doesn't fit another section."
                           (valueChange)="patch(s, { body: $event })" />
              @for (item of c.custom(s).items; track i; let i = $index) {
                <pf-item [title]="item.title" fallbackTitle="New entry"
                         [startOpen]="!item.title"
                         [first]="i === 0" [last]="i === c.custom(s).items.length - 1"
                         (moveUp)="move(s, i, -1)" (moveDown)="move(s, i, 1)" (remove)="removeAt(s, i)">
                  <pf-text [label]="c.custom(s).layout === 'stats' ? 'Figure' : 'Title'" [value]="item.title" [maxlength]="120"
                           [placeholder]="c.custom(s).layout === 'stats' ? 'e.g. 42%' : ''"
                           (valueChange)="patchAt(s, i, { title: $event })" />
                  <pf-textarea [label]="c.custom(s).layout === 'stats' ? 'Caption' : 'Description'"
                               [value]="item.description" [rows]="3" [maxlength]="400"
                               (valueChange)="patchAt(s, i, { description: $event })" />
                </pf-item>
              }
              <pf-add-button label="Add an entry" (add)="addCustom(s)" />
            }
          }

          <!-- Per-section appearance -->
          <details class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <summary class="px-3 py-2.5 text-[12px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
              Section appearance
            </summary>
            <div class="p-3 grid gap-3 border-t border-slate-200 dark:border-slate-800">
              <pf-select label="Vertical spacing" [value]="s.style.padding || 'cozy'" [options]="paddingOptions"
                         (valueChange)="style(s, { padding: $any($event) })" />
              <pf-select label="Background" [value]="s.style.background || 'none'" [options]="backgroundOptions"
                         (valueChange)="style(s, { background: $any($event) })" />
              <pf-select label="Entrance animation" [value]="s.style.animation || 'none'" [options]="animationOptions"
                         (valueChange)="style(s, { animation: $any($event) })" />
            </div>
          </details>
        </div>
      </div>
    } @else {
      <div class="h-full flex flex-col items-center justify-center text-center p-8">
        <div class="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 grid place-items-center mb-3.5" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="w-5 h-5 text-slate-500 dark:text-slate-400">
            <path d="M4 5h16M4 12h10M4 19h7"/>
          </svg>
        </div>
        <p class="text-[13px] font-semibold text-slate-700 dark:text-slate-200">Pick a section to edit</p>
        <p class="text-[12px] text-slate-500 dark:text-slate-400 mt-1 max-w-[25ch]">
          Choose one from the list, or add a new one.
        </p>
      </div>
    }
  `,
})
export class SectionEditorComponent {
  readonly store = inject(PortfolioStoreService);
  readonly c = cfg;

  readonly section = this.store.selectedSection;

  readonly platformOptions = [
    { value: 'website', label: 'Website' }, { value: 'github', label: 'GitHub' },
    { value: 'linkedin', label: 'LinkedIn' }, { value: 'twitter', label: 'Twitter' },
    { value: 'instagram', label: 'Instagram' }, { value: 'dribbble', label: 'Dribbble' },
    { value: 'behance', label: 'Behance' }, { value: 'youtube', label: 'YouTube' },
  ];
  readonly customLayouts = [
    { value: 'text', label: 'Text only' }, { value: 'cards', label: 'Cards' }, { value: 'stats', label: 'Stats' },
  ];
  readonly paddingOptions = [
    { value: 'compact', label: 'Compact' }, { value: 'cozy', label: 'Default' }, { value: 'spacious', label: 'Spacious' },
  ];
  readonly backgroundOptions = [
    { value: 'none', label: 'None (page colour)' }, { value: 'surface', label: 'Subtle surface' },
    { value: 'accent-tint', label: 'Accent tint' }, { value: 'contrast', label: 'Contrast block' },
  ];
  readonly animationOptions = [
    { value: 'none', label: 'None' }, { value: 'fade-up', label: 'Fade up' }, { value: 'fade-in', label: 'Fade in' },
  ];

  /** Context passed to the AI bio helper so it writes about the right person. */
  readonly displayName = computed(() => {
    const p = this.store.portfolio();
    const hero = p?.sections.find(s => s.type === 'hero');
    return hero ? cfg.hero(hero).headline : '';
  });
  readonly roleText = computed(() => {
    const p = this.store.portfolio();
    const hero = p?.sections.find(s => s.type === 'hero');
    return hero ? cfg.hero(hero).subheadline : '';
  });
  readonly skillNames = computed(() => {
    const p = this.store.portfolio();
    const skills = p?.sections.find(s => s.type === 'skills');
    return skills ? cfg.skills(skills).groups.flatMap(g => g.items.map(i => i.name)) : [];
  });

  meta(section: PortfolioSection) { return sectionMeta(section.type); }
  heading(section: PortfolioSection): string {
    return (section.config as { heading?: string }).heading ?? '';
  }

  // ── Flat config writes ────────────────────────────────────────────────────
  patch(section: PortfolioSection, value: object): void {
    this.store.updateSectionConfig(section.id, value);
  }
  set(section: PortfolioSection, value: object): void {
    this.store.setSectionConfig(section.id, value);
  }
  style(section: PortfolioSection, value: object): void {
    this.store.updateSectionStyle(section.id, value);
  }

  // ── Generic `items[]` helpers ─────────────────────────────────────────────
  private itemsOf(section: PortfolioSection): any[] {
    return ((section.config as { items?: any[] }).items ?? []);
  }

  patchAt(section: PortfolioSection, index: number, value: object): void {
    const items = [...this.itemsOf(section)];
    items[index] = { ...items[index], ...value };
    this.store.updateSectionConfig(section.id, { items });
  }

  /** Structural write (a whole array replaced) — distinct undo step. */
  setAt(section: PortfolioSection, index: number, value: object): void {
    const items = [...this.itemsOf(section)];
    items[index] = { ...items[index], ...value };
    this.store.setSectionConfig(section.id, { items });
  }

  removeAt(section: PortfolioSection, index: number): void {
    this.store.setSectionConfig(section.id, { items: this.itemsOf(section).filter((_, i) => i !== index) });
  }

  move(section: PortfolioSection, index: number, delta: number): void {
    this.store.setSectionConfig(section.id, { items: moveInArray(this.itemsOf(section), index, index + delta) });
  }

  private append(section: PortfolioSection, item: object): void {
    this.store.setSectionConfig(section.id, { items: [...this.itemsOf(section), item] });
  }

  addExperience(s: PortfolioSection): void {
    const item: ExperienceItem = { id: uid('exp'), role: '', company: '', location: '', startDate: '', endDate: '', current: false, bullets: [] };
    this.append(s, item);
  }
  addEducation(s: PortfolioSection): void {
    const item: EducationItem = { id: uid('edu'), institution: '', degree: '', field: '', startDate: '', endDate: '', grade: '' };
    this.append(s, item);
  }
  addProject(s: PortfolioSection): void {
    const item: ProjectItem = { id: uid('prj'), title: '', description: '', imageUrl: '', url: '', githubUrl: '', tags: [], featured: false, role: '', year: '', outcome: '' };
    this.append(s, item);
  }
  addService(s: PortfolioSection): void {
    const item: ServiceItem = { id: uid('svc'), title: '', description: '', priceFrom: '', bullets: [] };
    this.append(s, item);
  }
  addAchievement(s: PortfolioSection): void {
    const item: AchievementItem = { id: uid('ach'), title: '', issuer: '', date: '', description: '' };
    this.append(s, item);
  }
  addCertification(s: PortfolioSection): void {
    const item: CertificationItem = { id: uid('crt'), name: '', issuer: '', issueDate: '', credentialId: '', credentialUrl: '' };
    this.append(s, item);
  }
  addTestimonial(s: PortfolioSection): void {
    const item: TestimonialItem = { id: uid('tst'), quote: '', author: '', role: '', avatarUrl: '' };
    this.append(s, item);
  }
  addBlog(s: PortfolioSection): void {
    const item: BlogItem = { id: uid('pst'), title: '', excerpt: '', url: '', date: '', coverUrl: '' };
    this.append(s, item);
  }
  addCustom(s: PortfolioSection): void {
    const item: CustomItem = { id: uid('itm'), title: '', description: '' };
    this.append(s, item);
  }

  // ── Skills (nested groups) ────────────────────────────────────────────────
  skillNamesOf(group: SkillGroup): string[] {
    return group.items.map(i => i.name);
  }

  private groupsOf(section: PortfolioSection): SkillGroup[] {
    return cfg.skills(section).groups ?? [];
  }

  patchGroup(section: PortfolioSection, index: number, value: Partial<SkillGroup>): void {
    const groups = [...this.groupsOf(section)];
    groups[index] = { ...groups[index], ...value };
    this.store.updateSectionConfig(section.id, { groups });
  }

  setGroupSkills(section: PortfolioSection, index: number, names: string[]): void {
    const groups = [...this.groupsOf(section)];
    // Preserve any level already recorded against a name that survived the edit.
    const previous = new Map(groups[index].items.map(i => [i.name, i.level]));
    groups[index] = { ...groups[index], items: names.map(name => ({ name, level: previous.get(name) })) };
    this.store.setSectionConfig(section.id, { groups });
  }

  addGroup(section: PortfolioSection): void {
    this.store.setSectionConfig(section.id, {
      groups: [...this.groupsOf(section), { id: uid('grp'), label: '', items: [] }],
    });
  }

  removeGroup(section: PortfolioSection, index: number): void {
    this.store.setSectionConfig(section.id, { groups: this.groupsOf(section).filter((_, i) => i !== index) });
  }

  moveGroup(section: PortfolioSection, index: number, delta: number): void {
    this.store.setSectionConfig(section.id, { groups: moveInArray(this.groupsOf(section), index, index + delta) });
  }

  // ── Social links (named `links`, not `items`) ─────────────────────────────
  private linksOf(section: PortfolioSection): SocialLinkItem[] {
    return cfg.social(section).links ?? [];
  }

  patchLink(section: PortfolioSection, index: number, value: Partial<SocialLinkItem>): void {
    const links = [...this.linksOf(section)];
    links[index] = { ...links[index], ...value };
    this.store.updateSectionConfig(section.id, { links });
  }

  addLink(section: PortfolioSection): void {
    this.store.setSectionConfig(section.id, {
      links: [...this.linksOf(section), { id: uid('lnk'), platform: 'website', url: '', label: '' }],
    });
  }

  removeLink(section: PortfolioSection, index: number): void {
    this.store.setSectionConfig(section.id, { links: this.linksOf(section).filter((_, i) => i !== index) });
  }

  moveLink(section: PortfolioSection, index: number, delta: number): void {
    this.store.setSectionConfig(section.id, { links: moveInArray(this.linksOf(section), index, index + delta) });
  }
}
