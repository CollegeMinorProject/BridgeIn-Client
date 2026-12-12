# AGENTS.md

## 1. Project Overview

This project is BridgeIn, an AI-powered professional networking and recruitment platform.

### Frontend Stack

- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Framer Motion
- Lucide React

### Primary Objectives

- Deliver a premium, modern and professional SaaS interface.
- Establish a consistent global design system.
- Support light, dark and system themes.
- Improve usability, responsiveness and accessibility.
- Preserve all existing application functionality.
- Redesign the application incrementally, one page at a time.

## 2. Available Skills

Use the following installed skills according to their responsibilities.

| Skill | Responsibility |
|---|---|
| `$graphify` | Codebase exploration, architecture and dependency analysis |
| `$ponytail` | Minimal, maintainable implementation |
| `$shadcn` | UI component selection, composition and reuse |
| `$impeccable` | Visual refinement, interactions and accessibility |
| `$ui-ux-pro-max` | Design planning, responsive layouts and UX decisions |
| `$web-design-guidelines` | Final UI, usability and accessibility audit |
| `$caveman` | Concise communication when explicitly requested |

Read the relevant SKILL.md instructions before using a skill.

Do not invoke every skill for every task. Select skills based on the scope and complexity of the requested change.

## 3. Skill Priority and Responsibilities

### Graphify — Understand Before Changing

Use Graphify when:

- Redesigning an existing page.
- Modifying shared components.
- Investigating unfamiliar code.
- Understanding dependencies between Client and Server.
- Identifying potential regressions.

Identify existing components, hooks, API calls, state management, routing and reusable functionality.

Verify important findings against the actual source code.

Do not perform a full repository analysis for trivial styling changes.

### UI/UX Pro Max — Design Planning

Use UI/UX Pro Max to establish:

- Page layouts.
- Visual hierarchy.
- Typography.
- Spacing.
- Responsive behaviour.
- Component placement.
- User experience improvements.
- Information architecture.

User-provided design references take priority over automatically generated design recommendations.

### shadcn — Component Implementation

Use shadcn for:

- Buttons.
- Dialogs.
- Dropdown menus.
- Forms.
- Inputs.
- Tabs.
- Sidebars.
- Tooltips.
- Tables.
- Skeleton loaders.
- Sheets.
- Popovers.
- Other appropriate interface primitives.

Before creating a custom component, check whether an equivalent already exists in the project or shadcn.

Do not unnecessarily reinstall or overwrite existing components.

### Ponytail — Implementation Simplicity

Apply Ponytail principles throughout implementation.

- Make the smallest change that fully satisfies the requested design.
- Reuse existing components, hooks and utilities.
- Avoid unnecessary abstractions.
- Avoid duplicated code.
- Avoid unnecessary dependencies.
- Avoid premature optimisation.
- Avoid unrelated refactoring.
- Prefer straightforward and readable implementations.

Simplicity applies to implementation complexity, not visual quality.

Do not sacrifice accessibility, maintainability or design fidelity merely to reduce the number of lines of code.

### Impeccable — Visual Refinement

Use Impeccable after the initial implementation to refine:

- Visual hierarchy.
- Typography.
- Alignment.
- Spacing.
- Colour contrast.
- Component consistency.
- Interaction states.
- Responsive layouts.
- Empty states.
- Loading states.
- Error states.
- Accessibility.
- Overall visual quality.

Avoid generic AI-generated interface patterns.

Do not allow visual refinement to expand the task beyond the requested scope.

### Web Design Guidelines — Final Audit

Use Web Design Guidelines after implementation and visual refinement.

Audit the interface for:

- Accessibility.
- Keyboard navigation.
- Focus states.
- Semantic HTML.
- Responsive behaviour.
- Form usability.
- Interaction consistency.
- Animation accessibility.
- Performance-related UI issues.

Fix relevant issues introduced by the redesign.

Report unrelated pre-existing issues separately rather than automatically modifying unrelated code.

### Caveman — Communication

Use Caveman only when explicitly requested by the user.

Caveman must affect communication style only.

It must not reduce:

- Code quality.
- Implementation completeness.
- Testing quality.
- Documentation accuracy.
- Design quality.
- Reasoning depth.

## 4. Design References

Use the following directory structure when available:

```text
design-references/
├── theme.css
├── DESIGN.md
├── shared/
├── authentication/
├── feed/
├── profile/
├── messaging/
├── connections/
├── jobs/
├── candidate/
├── recruiter/
├── admin/
└── settings/
```

References may include:

- Tweakcn theme CSS.
- Screenshots.
- Component source code.
- Component registry URLs.
- Design inspiration links.
- User-provided instructions.

### Design Authority

When design instructions conflict, follow this priority:

1. Explicit user instructions.
2. User-selected design references.
3. Existing Tweakcn design tokens.
4. Existing project design conventions.
5. Skill-generated recommendations.

Do not replace user-selected design decisions without a functional or accessibility reason.

## 5. Global Design System

Use the exported Tweakcn theme located at:

```text
design-references/theme.css
```

If the file does not exist, do not invent a replacement theme without user approval.

### Theme Requirements

- Light mode.
- Dark mode.
- System theme.
- Persistent theme preference using localStorage.
- Operating system theme detection.
- Reusable theme provider.
- Accessible theme switcher.
- Prevention of unnecessary theme flashing.

Inspect the installed Tailwind version before integrating theme CSS.

Preserve existing Tailwind configuration, custom styles and necessary imports.

### Semantic Design Tokens

Prefer semantic Tailwind classes:

```text
bg-background
text-foreground
bg-card
text-card-foreground
bg-primary
text-primary-foreground
bg-secondary
bg-muted
text-muted-foreground
bg-accent
text-accent-foreground
bg-popover
border-border
ring-ring
bg-destructive
```

Avoid hardcoded colours unless required for a specific semantic purpose.

Both themes must remain visually consistent and accessible.

## 6. Visual Design Principles

The application should feel like a premium professional networking and recruitment platform.

Prioritise:

- Clean layouts.
- Strong visual hierarchy.
- Professional typography.
- Consistent spacing.
- Restrained colour palettes.
- Subtle borders and shadows.
- Clear navigation.
- Appropriate information density.
- Accessible interactions.
- Responsive behaviour.

Avoid:

- Excessive gradients.
- Excessive glassmorphism.
- Unnecessary decorative elements.
- Oversized headings.
- Excessive rounded cards.
- Cards nested inside cards without purpose.
- Unnecessary whitespace.
- Generic dashboard templates.
- Excessive animations.
- Inconsistent icon sizes.

Visual choices must follow the selected design references.

## 7. Framer Motion Guidelines

Use the existing Framer Motion installation.

Do not install another animation library unless explicitly requested.

Use animations for:

- Page transitions.
- Dialogs.
- Dropdown menus.
- Sidebar interactions.
- Tabs.
- Expandable sections.
- Notifications.
- Loading transitions.
- Meaningful feedback.
- Subtle micro-interactions.

Animation requirements:

- Keep animations purposeful and responsive.
- Prefer opacity and transform animations.
- Avoid unnecessary layout animations.
- Avoid animating every element.
- Respect prefers-reduced-motion.
- Avoid blocking user interactions.
- Preserve existing functionality during transitions.

Do not introduce animations solely for decoration.

## 8. Mandatory Page Redesign Workflow

### Phase 1 — Understand

Skills: Graphify

- Inspect the requested page.
- Identify its components and dependencies.
- Understand its existing functionality.
- Identify reusable components.
- Identify regression risks.
- Inspect relevant API calls, hooks and state management.

### Phase 2 — Plan

Skills: UI/UX Pro Max

- Inspect the provided design references.
- Determine the intended layout.
- Identify necessary components.
- Establish responsive behaviour.
- Identify required interaction states.
- Ensure compatibility with the existing design system.

Keep planning proportional to the task.

### Phase 3 — Implement

Skills: shadcn, Ponytail

- Reuse existing components.
- Implement the selected design.
- Apply semantic design tokens.
- Preserve functionality.
- Keep implementation simple.
- Add Framer Motion animations where appropriate.
- Avoid unrelated changes.

### Phase 4 — Polish

Skills: Impeccable

- Refine spacing and alignment.
- Improve visual hierarchy.
- Verify typography.
- Improve interaction states.
- Check responsive behaviour.
- Ensure consistency across both themes.
- Compare the result against the design references.

### Phase 5 — Audit

Skills: Web Design Guidelines

- Audit accessibility.
- Verify keyboard navigation.
- Verify focus indicators.
- Check colour contrast.
- Check semantic HTML.
- Check interaction behaviour.
- Resolve relevant UI issues.

### Phase 6 — Verify

Use available browser automation or browser inspection tools.

Test the actual rendered interface whenever possible.

Verify:

- Desktop: 1440px.
- Laptop: 1024px.
- Tablet: 768px.
- Mobile: 390px.
- Light mode.
- Dark mode.
- Loading states.
- Empty states.
- Error states.
- Form validation.
- Existing user interactions.

Run available project commands for:

- Type checking.
- Linting.
- Building.
- Relevant automated tests.

Do not claim that a test passed unless it was actually executed successfully.

If browser tools are unavailable, explicitly report that visual verification could not be completed.

### Phase 7 — Final Review

Skills: Ponytail, Graphify when relevant

- Review the final diff.
- Remove unnecessary code introduced during implementation.
- Verify that unrelated files were not modified.
- Refresh the Graphify knowledge graph when structural changes make it necessary.
- Report implementation and verification results.

## 9. Strict Functional Restrictions

Unless explicitly requested, do not modify:

- Backend APIs.
- Server-side business logic.
- Database schemas.
- Authentication logic.
- Authorisation logic.
- Existing API contracts.
- Routing behaviour.
- Socket.io events.
- WebRTC functionality.
- State management behaviour.
- AI recruitment functionality.
- Resume screening logic.
- Existing user permissions.

Do not:

- Remove existing features.
- Replace real data with mock data.
- Introduce placeholder functionality.
- Rewrite working components unnecessarily.
- Upgrade dependencies without justification.
- Install unnecessary packages.
- Modify unrelated pages.
- Perform unrelated architectural refactoring.

If a design requires a functional or architectural change, explain the requirement and obtain approval before proceeding.

## 10. Shared Component Rules

Before creating a component:

1. Search for an existing equivalent.
2. Check shared project components.
3. Check existing shadcn components.
4. Extend or compose existing components when appropriate.
5. Create a custom component only when necessary.

Avoid abstractions that are unlikely to be reused.

Maintain consistent component variants, naming and behaviour.

Changes to shared components must account for their impact on other pages.

## 11. Responsive Design Requirements

Every redesigned page must support:

- Mobile phones.
- Tablets.
- Laptops.
- Desktop monitors.

Ensure:

- No unintended horizontal scrolling.
- Appropriate mobile navigation.
- Readable text.
- Accessible touch targets.
- Responsive forms.
- Responsive dialogs.
- Appropriate table overflow behaviour.
- Consistent spacing across screen sizes.

Do not simply shrink desktop layouts to fit mobile screens.

## 12. Task-Specific Skill Selection

Use the smallest appropriate combination of skills.

| Task | Recommended Skills |
|---|---|
| Small styling fix | Ponytail, Impeccable |
| shadcn component issue | shadcn, Ponytail |
| Complete page redesign | Graphify, UI/UX Pro Max, shadcn, Ponytail, Impeccable, Web Design Guidelines |
| Theme integration | shadcn, Ponytail, Impeccable |
| Responsive layout fix | UI/UX Pro Max, Impeccable, Ponytail |
| Accessibility audit | Web Design Guidelines, Impeccable |
| Architecture investigation | Graphify |
| Code simplification | Ponytail |
| Visual polishing | Impeccable |
| Concise communication | Caveman, when requested |

Avoid redundant analysis when multiple skills provide overlapping recommendations.

## 13. Completion Report

After completing a task, provide a concise report containing:

### Changes

Summarise the implemented design changes.

### Files

List the important modified files.

### Skills

Mention the skills actually used.

### Functionality

Confirm which existing behaviours were preserved.

### Verification

Report the tests and visual checks actually performed.

### Remaining Issues

Report unresolved issues, limitations or checks that could not be completed.

Do not hide failures or make unsupported claims about verification.

## 14. Operating Rules

- Work on one requested page or feature at a time.
- Do not redesign the entire application automatically.
- Inspect existing code before making changes.
- Follow user-selected design references.
- Preserve functionality.
- Prefer reuse over duplication.
- Keep implementation proportional to the task.
- Verify the actual result whenever possible.
- Stop after completing the requested scope.
- Wait for the next user instruction.