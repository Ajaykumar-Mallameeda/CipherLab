# Route and runtime ownership

The protected Next layout validates the session against the FastAPI identity authority. The Next proxy holds the requested internal destination and the sign-in flow validates safe return paths. FastAPI owns authoritative identity, account authorization, graded scores and persisted reviews. The existing owner-scoped browser storage contract remains in use.

| Route | Mounted implementation |
|---|---|
| `/`, `/login` | Next public entry and login. The public demo consumes shared validated textbook RSA. |
| `/dashboard`, `/settings` | Next domain directory and settings. Only Cryptography has an active workspace. Planned and unknown domain pages recover through the directory. |
| `/workspace/cryptography`, `/studio`, `/playground`, `/sandbox`, `/pki`, `/challenges`, `/notebook`, `/resources` under the Cryptography workspace | Protected `WisePrototypeClient` and the adapted Wise HTML/CSS/JS own these surfaces. The dashboard uses server review progress and the account-scoped Teaching draft for its resume action. Resource `#hardware` and `#documentation` have direct mounted destinations. Virtual execution remains the sole implemented adapter. |
| `/workspace/cryptography/teach`, `/workspace/cryptography/learn`, `/workspace/cryptography/learn/rsa/<scene>` | React `VisualTeachingWorkspace` owns the scene registry, inputs, review/assessment, the common event transport and caption. Valid direct scene intent takes precedence over resume. The isometric diagram remains default. Roles and Modulus support the opt-in hybrid proof. |
| `/workspace/<other-domain>` | Shared protected planned-domain shell. |

The React alternatives under `apps/web/features` for Studio, Sandbox, Playground, PKI, Challenges and Notebook remain dormant for these production routes. Existing saved records and the two runtime storage schemas remain valid. Consolidation is incremental through the [transfer contract](EXPERIMENT_TRANSFER.md) and common workbench semantics. The accepted HTML reference is immutable. See the [RE-H01 evidence](RE-H01.md), [RE-H05 dashboard](RE-H05.md) and [authoring guide](HYBRID_AUTHORING.md).
