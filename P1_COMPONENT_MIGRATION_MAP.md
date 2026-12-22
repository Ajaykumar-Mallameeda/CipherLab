# P1 component migration map

| Wise source | React / service destination | Status |
|---|---|---|
| `entry`, `converter`, `preview-message` | `app/page.tsx`, `app/login/page.tsx`, `components/rsa-preview.tsx` | Reconstructed entry and backend-owned authentication; computed RSA round trip |
| Client domain-selection requirement | `app/(protected)/dashboard/page.tsx`, domain API | New registry-driven domain selection |
| `unified-nav`, `topbar`, navigation groups | workspace layout, `SessionHeader`, `ThemeButton` | Scoped navigation, compact/mobile states, search dialog and theme |
| `dashboard()` | workspace dashboard, `RsaPreview`, `OrientationProgress` | Original two-column composition and progress; pending experiment links |
| `tree`, `scenes` | `features/curriculum.tsx`, `features/orientation.tsx` | Catalog API and ordered 16-scene registry; first two interactive |
| `diagram`, actor nodes, `theory`, `next`, `prev`, `replay` | `Orientation`, instrument/channel styles | Actor selection, key-role explanation and orientation review persistence |
| `ToyRSA.power`, reference preview | `packages/crypto-education/index.ts` | Bounded BigInt RSA using shared modular exponentiation; P2 can extend computation |
| Studio, Playground, Sandbox | `components/lab-foundation.tsx` | Explicit pending layout regions; execution deferred |
| Challenges and Notebook | `LabFoundation` | Pending record/report and challenge layout regions |
| `theme`, `openSearch`, compact state | Workspace layout and theme control | Browser-local preferences and catalog/navigation search |
| Progress and ownership | FastAPI `/progress`, existing PostgreSQL entities | Two distinct seed lessons `start` and `actors`; existing `orientation` metadata row retained |

P2 integration points are the scene registry, math package and instrument/inspector layout. P1 records ungraded orientation review after both actors have been inspected; it does not grade mathematical tasks. P2 will require validated execution and scene-specific state, event sequencing and persistence. The original artifact remains immutable.
