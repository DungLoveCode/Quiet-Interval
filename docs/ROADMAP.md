# Development roadmap

Stages are provisional. Review and approve each stage before implementation. See [product requirements](PRODUCT.md) for scope and [progress](PROGRESS.md) for the current handoff.

| Stage | Deliverable and review |
| --- | --- |
| 1. Project foundation | Inspect the starter, verify configuration and tooling, and establish project instructions, requirements, roadmap, and progress. |
| 2. Product identity and branding | Agree on audience, positioning, name, and personality. Explore at least three original logo directions, then refine and test the selected mark. Deliver approved assets and brand guidelines. |
| 3. Design foundation | The [global design system](DESIGN.md) is approved, including the summer window direction and selective shadcn/ui with Radix. |
| 4. Workspace interface | The redesigned [summer-window workspace](DESIGN.md) is approved. The paper timer panel includes the countdown, duration editor, and category controls. |
| 5. Timer functionality | The [countdown](features/countdown.md), [post-session break](features/break.md), [stopwatch](features/stopwatch.md), and final session-action polish are accepted. |
| 6. Backend and authentication | [Approved](features/backend.md#account-policy). Email signup signs users in immediately without verification and requires password confirmation. Sign-in, signup, and password reset include Show/Hide controls. The updated signup passed on Neon development. Google sign-in passed against both Neon branches. |
| 7. Focus statistics | [Approved](features/backend.md#focus-statistics) on Neon development. Today, Last 7 days, and All time show focus totals and animated activity and category charts. Aggregate saves support retries and account isolation. |
| 8. Wallpaper picker | Approved. The picker includes the five supplied images, Summer Window, and Plain. Lily Pond is the default, and the selected wallpaper is restored on reload. |
| 9. Release verification | [Netlify publishing instructions](../README.md#publish-on-netlify) are ready. Finish the production Neon migration review, artwork permissions check, and hosted smoke test before public launch. Brevo is deferred. |
