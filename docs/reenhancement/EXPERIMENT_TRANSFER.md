# Versioned experiment transfer contract

Authoritative implementation: `apps/web/lib/experiment-transfer.ts`. The existing validated shared RSA engine computes the exact result for the entered parameters. Transfer is an explicit snapshot, with the originating scene and current user draft preserved.

| Field | Meaning |
|---|---|
| `version` | Integer 1. Unsupported versions are rejected. |
| `origin`, `destination` | Teaching, Studio or legacy source; Studio or Sandbox target. Destination must match the route. |
| `scene` | Stable registry slug or null for an origin without a scene. Teaching requires a valid slug. |
| `draft` | `p`, `q`, `e`, `m`, exact nonnegative decimal strings, at most nine digits each. Distinct primes, exponent range/coprimality and message range are validated by `rsaExperiment`. |
| `bits`, `primeBits` | Chosen prime generator bit length 3–8, plus recomputed actual width for each prime. |
| `result` | `source: shared-textbook-rsa`, exact decimal strings for `n`, `phi`, `d`, `ciphertext`, `recovered`. The destination recalculates these from validated inputs. |

The URL carries a UUID reference in `?transfer=`. The payload is tab-local session storage under `cipherlab-transfer-v1:<account>:<uuid>`. A missing, invalid or other-account reference yields an explicit error. A per-transfer applied marker prevents reapplying the initial snapshot over later user edits on refresh. Existing complete, unique `p,q,e,m` legacy queries remain supported, validated at the same boundary. Preserve the original scene when moving from Teaching to Studio and then Sandbox, and route Return to Lesson through that stable scene ID. Existing Wise and React notebook schemas are unchanged.

Reference fixture `p=61,q=53,e=17,m=65` produces `n=3233,phi=3120,d=2753,ciphertext=2790,recovered=65`. The destination uses supplied `65` rather than the old unrelated default `7`. Browser regressions in `tests/e2e/reh01.spec.ts` cover transfer, custom edits, reload, origin return, invalid request and frozen-format Notebook import.
