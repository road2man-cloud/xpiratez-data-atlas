# XPZ-C-0001 — actual bounded ALT4 matched replay result

Shared ledger revision 15; PR 170 remains draft. Workflow commit 0d97f349e07644afda3ee187b6c9ec67f0f27e09; run 47567404625, job 145822191612 completed success. Artifact 15952553262 (18657 bytes, SHA256 0409b7cdb2826ee66d4e3e92f6664d41e5e55e098b25098f85edf40614711517), 21 uploaded files. Job log fetched and six JSON reports parsed independently; artifact metadata verified, ZIP contents not independently extracted.

Pinned main 2ac2d080b94cd6bbc844c9af7da2eaf1e3adea68; checkpoint 2108 actions; old planner 1cd4b19942f12500b2e052fcea279f6c9a8e9134; new 7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7; harness 29f768a3c2c294b1f86f2d7bfb9acb206a088892. Native focused regression 6/6; item-only event checks pass; harness self-test pass.

|Pair|Old wall ms|New wall ms|Old peak RSS KiB|New peak RSS KiB|
|---|---:|---:|---:|---:|
|0|74112.675777|66192.892462|4611144|4608040|
|1|76248.099176|69153.127329|4089972|4107596|
|2|67958.538960|68154.084812|4130320|4128200|
|Mean|72773.104638|67833.368201|4277145.33|4281278.67|

Mean wall time reduction 6.78786%; median 74112.675777 -> 68154.084812 ms. Peak RSS mean essentially unchanged (+0.0966%). Pair 2 slightly slower. Three pairs are not a robust throughput estimate for all production.

All six reports exactly identical after excluding sample, variant, wallMs and peakRssKiB. 14 plans, 13202 visits, 7 processed attempts per run; no deadlines; canonical and final actions both 2108. History 0e5875019ca15478868f2002dd7bd876d4c1f72db7f28e38d0819384812fbf04; state 2f4d4d3d3057dd67fdade627a17d5cadfc32c7720ea1f1d60acc2f1a9000771a; attempt ledger 3322bfebec29aa2b726f1dd3a7139f2eb3b799ac8b121aaef483cf985145a64d. Four distinct blocked targets: stock:STR_DOCTOR_X_KNIGHT_60, STR_SPACE_SURVIVAL, stock:STR_DOCTOR_X_A60, STR_WIZ_081. No newly accepted action or certified row. Not evidence for equivalence on successful new routes or physical engine replacement.

Next: separate bounded same-runner paired test with optimized module in both samples, change only on-disk planner blob from old to new, verify real acquisitionVersion/stateKey and compare actual target selection, retry visits, time, history/state/ledger. Do not repeat the completed six-sample algorithm-only A/B; do not alter production or bypass signature invalidation. A retains integration authority. No main or ledger changes, merge or publication.
