# RE-H03 design system and shared workbench

File and test map. Extend packages/design-system/tokens.css and the existing UI primitives. Use the actual Teaching and Wise status surfaces and the protected preview route. Test the phone-width component states, native keyboard dialog and contrast in both themes. Retain the underlying visual layouts.

## Completion evidence

**PASS WITH CONDITIONS.** The workbench tokens inherit the accepted forest/lime palette and type. The new components use native controls, exact text values, explicit status, a titled native modal and a responsive stage/inspector layout. The Wise runtime uses shared status and focus tokens at its theme boundary. Existing domain routes retain their layouts. The preview is protected and available in development or an explicitly enabled local verification build.

Impeccable informed the audit of stage, inspector and navigation hierarchy. Unslop informed the choice to keep one focal stage and omit decorative chrome. UI/UX Pro Max 2.15.0 supplied the focus and status guidance. The installed design-system skill informed semantic aliases over the existing tokens. The [design system](../../DESIGN.md) and [product](../../PRODUCT.md) record the defaults.

Playwright activated the dialog with Enter, dismissed it with Escape and verified focus return. Real 360/390/768/1024/1440 captures in both themes showed no preview document overflow, with sampled axe finding no violations. Evidence is under `.cache/reh03-evidence`. Numerical contrast samples for the light/dark success, error and focus pairs were 8.52:1 or higher. The RE-H00 component, Teaching and Wise screenshots are the before reference. A parallel regression run revealed a pre-hydration draft edit race. Teaching now keeps parameters disabled until drafts are restored.

The production build and TypeScript pass. The legacy Wise lint warnings remain. This package makes no performance improvement claim, changes no stored format and adds no dependency. RE-H06 owns the Teaching shell's existing layout and accessibility findings. Roll back by using the RE-H02 checkpoint in a separate worktree or a reviewed revert.

References reviewed for focus appearance, semantic status and reflow. [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [GetDesign catalog approach](https://getdesign.md/about).
