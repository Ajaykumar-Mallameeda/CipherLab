# RE-H00 recovery and rerun

Use the annotated local tag as the recovery point. Confirm its peeled object ID before review.

```powershell
git rev-parse 'cipherlab-pre-reenhancement-2026-12-26^{commit}'
git rev-parse 'cipherlab-reenhancement^{commit}'
git worktree add --detach ../CipherLab-reh00-review cipherlab-pre-reenhancement-2026-12-26
```

Choose a new destination path. Opening the checkpoint in a separate worktree preserves the existing checkout and its excluded files. Leave all historical tags in place. The original source patch and an archive of the checkpoint, generated locally in `.cache/re-h00/evidence/`, are alternative recovery inputs. Inspect the source patch against the recorded parent using `git apply --check` in a separate worktree before applying it. Restore only the files selected in the inventory. The patch covers approved application changes, while the archive also contains the baseline documentation.

For local reprovisioning, use [the project quick start](../../README.md) with a new development database and isolated browser profile. The verified run used `npm ci --offline --no-audit --no-fund`, `uv sync --project apps/api --locked --offline --python 3.12`, and PostgreSQL 17. Set `DATABASE_URL` to the disposable database, `ENVIRONMENT=development`, `DEV_AUTH=true`, and `PUBLIC_ORIGIN` to the web origin, with Google credential settings empty. From `apps/api`, run `uv run --locked alembic upgrade head`, then `uv run --locked python -m app.seed`, and run Uvicorn on loopback. Set `API_INTERNAL_URL` to that server before `npm run build` and start the built web server on the configured origin. Set `RUN_DB_TESTS=1` only for the verified disposable database. Recreate test data from the tracked seed and tests. The local schema-only dump is supplemental fixture evidence and contains no rows. Existing app databases and browsers are outside this restoration procedure.

Browser harnesses use Playwright and local Edge. Set `REH00_URL` to the isolated web origin, `REH00_OUTPUT` to a fresh evidence directory, and `REH00_AXE` to an existing authorized local axe-core script. Run `node docs/re-h00/browser.mjs` for the captures and `node docs/re-h00/transfer.mjs` for the known failing direct transfer assertion and projector/keyboard probes. The historical mounted workflow script at `docs/audits/p2-a/browser-mounted-wise.mjs` was copied into the scratch candidate, with the original loopback port replaced by 38300, and run from there with fresh output folders. The original audit files and protected references stay in the original checkout. Evidence logs, browser screenshots, the schema dump, and hashes are kept locally. The browser harness creates fresh storage and disposable test sessions.

Set `PLAYWRIGHT_BASE_URL` to the isolated origin and `PLAYWRIGHT_CHANNEL=msedge` to repeat `npm run e2e -w @cipherlab/web -- --trace off`. For the numerical model, run `python docs/re-h00/independent-rsa.py` and `npm test`. The teaching fixtures verify round-trip functionality for small textbook examples. They carry no production security guarantee.

