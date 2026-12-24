# P1-X verification evidence

The baseline records the unchanged prototype and the pre-P1-X application. Historical P1 and P1-R evidence remains in its original directories.

- [Computed styles, geometry, interaction observations and timings](baseline/measurements.json)
- [Original](baseline/original/) and [pre-P1-X browser captures](baseline/current/)
- [Paired captures](baseline/comparisons/) and [contact sheets, video frames and image differences](baseline/review/)
- [Browser recordings and Chrome trace](baseline/motion/)
- [REA browser evidence](baseline/rea-prototype.json) and [Impeccable detector output](baseline/impeccable-source.json)
- [Run results and scope](../../p1x/P1X_REGRESSION_REPORT.md)

Run the capture scripts with the development sign-in and PostgreSQL instance isolated to the audit. The guided assessment intentionally records a result on the audit learner, and Notebook saves use the fresh browser context. Review transients in the WebM recordings and inspect the static comparisons at their recorded CSS viewport sizes.

For the post-change run, pass `--reconstructed` to the journey capture, Studio motion capture and contact-sheet renderer. The dedicated shell/dashboard, Studio transport, workflow, accessibility, and performance scripts write under [reconstructed](reconstructed/).
