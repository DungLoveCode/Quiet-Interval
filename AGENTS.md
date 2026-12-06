<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Focus App project instructions

## Scope and workflow

- At the start of substantial work, read this file, [current progress](docs/PROGRESS.md), and the relevant [requirements](docs/PRODUCT.md), [roadmap](docs/ROADMAP.md), and feature or design specifications. Inspect the files involved.
- Work on one agreed feature or stage at a time. Discuss scope, interactions, edge cases, and acceptance criteria. Present the design or architecture and a proportional implementation plan. Obtain approval before substantial implementation, new integrations, or significant redesigns.
- Implement the approved scope, verify it, and present changes, evidence, test results, assumptions, and limitations for review. After acceptance, update the relevant specification, roadmap, and progress. Start the next stage only with approval.
- Keep documentation concise. Preserve generated instructions. Keep approved brand assets and references in the repository when they exist. Create feature or architecture documents when they serve active work.

## Stack and hosting

- Use Bun, Next.js App Router, React, strict TypeScript, Tailwind CSS, and Biome. Read the relevant installed Next.js guides and verify official documentation for version-sensitive APIs. Add dependencies only when the approved stage needs them.
- Planned tools include Motion and Lucide React for UI, Zod for validation, Zustand where shared state warrants it, Recharts for analytics, and Vitest and Playwright for feature testing. Use localStorage or IndexedDB where appropriate.
- Use Next.js Server Actions and Route Handlers with Neon PostgreSQL and Drizzle. Evaluate Better Auth before the email/password and Google OAuth stage. Supabase, Stripe, and a separate backend framework are outside the scope.
- Keep database and auth secrets server-side. Validate untrusted input and derive user identity from the authenticated session. Verify record and category ownership, use versioned migrations, and obtain approval for destructive operations or external connections. Document required variables in `.env.example` with example values when integrations need them.
- The owner handles Netlify deployment. Keep a standard Next.js production build and server execution where required. Hosting accounts, credentials, deployment tools and workflows, domains, and DNS are outside agent scope.

## Design and skill selection

- Discover available tools and apply only those relevant to the stage. Use normal reasoning for product discovery. Use Taste Skill for art direction, Logo Design for original logo concepts and production assets, Hallmark for design alternatives and critique, and Unslop for independent review of substantial rendered interfaces. Report missing tooling and viable alternatives. Review third-party instructions, scripts, dependencies, and connections before execution.
- Use Build Web Apps for approved frontend implementation and React practices. Inspect the rendered app with Browser or Playwright. Use Neon tools at the backend stage when available. Prioritize architecture and deterministic testing for timer work.
- Follow the [design system](docs/DESIGN.md). The approved component system is shadcn/ui with Radix. Add individual components when an approved feature needs them. Use native controls for simple interactions and custom components for specialized timer and analytics interfaces.
- Design priority runs from explicit requirements and approved decisions, through correctness, accessibility, and usability, then approved brand and logo, approved design system and references, component conventions, and external recommendations. Explain conflicts. Preserve approved designs during audits and request approval for substantial changes.
- Agree on name and personality before logo exploration. Present at least three original concepts, seek direction approval, and validate small-size, favicon, light/dark, monochrome, and scalable use before delivering approved assets. Agree on site direction before the design system and component-library work.

## Verification

- Use feature-appropriate Biome, TypeScript, unit, integration, browser, accessibility, and production-build checks. Report observed results and limitations accurately. For substantial UI, inspect real interactions, responsive layouts, keyboard and focus behavior, contrast, reduced motion, and key states.
- Test timer transitions, active-time accuracy, background and refresh recovery, and duplicate prevention. Test auth, ownership, category preservation, synchronization, and analytics day boundaries when those features are developed. Keep timer logic independent of rendering, and avoid live announcements on every tick.
