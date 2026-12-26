# RE-H01 scope and verification map

- Production ownership. The protected workspace layout selects VisualTeachingWorkspace or WisePrototypeClient. The active Wise mount uses its adapted public HTML, CSS and JS. Keep the accepted original HTML immutable.
- Teaching navigation, review restoration and draft state live in VisualTeachingWorkspace and the scene registry. Exercise exact pathname intent, back/forward, reordered client responses and failed writes on mounted pages.
- Define boundary data in packages/contracts and the web runtime bridge. Check exact decimal strings, version, input bounds, owner, destination and scene intent. Keep both existing storage schemas.
- Exercise the mounted Wise Studio and Sandbox handoffs in tests/e2e/reh01.spec.ts. Keep dormant React tests distinct. Verify the approved fixture independently and rerun the existing workspace suites.

## Completion evidence

**PASS WITH CONDITIONS.** F02 and the plaintext transfer part of F03 passed mounted regression tests. F06 draft, stored review and review retry passed. F08 timestamps and operation claims remain subject to the RE-H06 transport work. F19 vectors and Wise integrity passed. F25 route and adapter ownership is explicit. Full engine replacement remains outside this incremental checkpoint.

| URL or surface | Active owner |
|---|---|
| `/workspace/cryptography/teach`, `/workspace/cryptography/learn` and descendants | Protected workspace layout selects the React VisualTeachingWorkspace. A valid explicit RSA slug or query scene wins over saved resume. The older orientation URL resolves to Roles. |
| Remaining Cryptography root and section URLs | Protected layout selects WisePrototypeClient with the adapted HTML, CSS and JS. Wise owns Studio, Playground, Sandbox, PKI, Challenges, Notebook, Resources and search. The React alternatives under apps/web/features remain dormant here. |
| Domain directory, Settings and other planned domains | Existing Next routes and shared shells. |

### Experiment transfer and persistence

`apps/web/lib/experiment-transfer.ts` validates the version-1 envelope with the shared textbook calculation. It records origin and destination, scene ID, exact string operands, chosen generator width, actual per-prime widths and recomputed result provenance. The URL carries an opaque reference and tab storage keys include the authenticated account. An unsupported, missing or cross-account reference returns an explicit error. The legacy four-field URL is accepted only when all fields are present once and validated. The destination validates the payload again and uses inputs, not transferred claims, for the mounted run. After application, later edits survive refresh. Sandbox applies parameters to the existing graph and retains existing graph edges/settings. Studio's transfer can update Sandbox without losing the originating lesson. Previous Wise Notebook and topology schemas remain unchanged; a sanitized export from the frozen runtime is committed as a restore fixture. Teaching reads its own versioned draft, can restore a started legacy Wise draft and keeps its server-authoritative progress and scores. Failed review writes can be retried and the pending scene survives refresh.

The common workbench vocabulary lives in `packages/contracts/workbench.ts`. Teaching exposes actual operation status and run identity. Wise exposes mapped state and run identity on its mounted status elements, with its existing ordered execution events and cancellation logic retained. Classroom playback and the planned renderer are still separate work in RE-H06 and RE-H07.

### Verification

- Red run before implementation, three mounted browser regressions failed against the accepted baseline. Sandbox received `7` for supplied `65`.
- `npm ci --offline --no-fund --no-audit` PASS. `npm test` PASS, 44 Vitest tests. `npm run typecheck` and `npm run build` PASS. Both independently computed vectors passed via `python docs/re-h00/independent-rsa.py`, including ciphertext 2790, recovered 65 and ciphertext 15, recovered 42.
- The Edge production browser suite exercised transfer, exact URLs, history, invalid rejection, failed sync and retry, reloaded progress, protected redirect and old Notebook restoration. It used a loopback production web build and the isolated, already migrated PostgreSQL development-auth stack. No backend code changed in this package.
- `npm run lint` preserved the baseline login effect error and seven runtime warnings. The touched Wise React mount no longer triggers the prior location.assign warning. Login is tracked under RE-H02.
- The accepted Wise file SHA-256 is `83a91ddd5141b6335ca954bddc73a05adc54fe6592b2dbf9aebcf97608aa28b7`. No new dependency.
- Browser capture evidence in the original workspace's `.cache/reh01-evidence` includes 64 scene captures and the responsive grid, axe and CDP records. The unresolved label-name mismatches and inherited 360px Teaching overflow are tracked in RE-H06. The unknown-domain probe expected a heading and timed out, as at baseline. The single lab sample is not an apples-to-apples performance comparison. Manual screen reader, touch and external deployment were outside these local checks.

Playwright, CDP, axe-core and the existing pytest-backed local stack were used. The initial production runner lacked the API URL at runtime and was restarted with the same loopback URL used at build time. Consulted [Next.js navigation](https://nextjs.org/docs/app/api-reference/functions/use-search-params), [RFC 8017](https://www.rfc-editor.org/rfc/rfc8017) and the P2-A ownership evidence for route behavior and the distinction between the educational calculation and standardized schemes. No third-party design assets were used.

Rollback is a separate checkout of the accepted RE-H00 tag, or a reviewed revert of this package on the implementation branch. Keep the account-local Wise and Teaching storage keys during rollback. See [RE-H00 rollback](../re-h00/ROLLBACK.md).
