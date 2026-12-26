# RE-H04 public landing page

Scope and test map. Keep the public headline, CTA and editorial layout in app/page.tsx. Reuse rsaReference, DomainVisual, Input and OperationResult for the editable landing demonstration. Verify keyboard submit, 65, a second input, both boundaries and invalid input with the public Playwright route.

## Completion evidence

**PASS WITH CONDITIONS.** The public route uses shared rsaReference and workbench primitives. The editable integer preview runs only on explicit submission, invalidates results on edit and reports exact ciphertext, recovery and equality. The public copy identifies 16 RSA scenes and Cryptography as available. No dependency or saved-data change.

- Fresh production build and TypeScript passed; 44 unit tests passed; lint passed with seven inherited Wise warnings. Mounted Playwright suite: 12 passed, one optional RE-H03 preview skipped. Fresh production RE-H04 regression passed after rebuild.
- Independent Python pow assertions passed for 65, 42, 0 and 3232. Invalid values rejected in browser. Existing sign-in destination tests passed.
- Prior campaign captures in `.cache/reh04-evidence` cover 360, 390, 768, 1024 and 1440 in both themes, with document width equal to viewport. Sampled axe had zero violations and incomplete color-contrast checks. Manual contrast and comparable performance delta remain unverified. Earlier evidence is retained; no new screenshot capture claimed.
- Original Wise SHA-256 matches RE-H00 (83a91ddd5141b6335ca954bddc73a05adc54fe6592b2dbf9aebcf97608aa28b7); annotated baseline tag resolves to 112694568364f8584d0470aaeb6e0df8b9241cbb. Rollback via reviewed revert of this checkpoint or separate RE-H03 checkout.
