# Rehearsal: intro dialog

Gold: StageShow `panel-annotation`, copied into `reference/`. Kept the cropped product window, a foreground parameter panel, measured cursor targets, a setting leading its visible consequence, and separate compact composition. Replaced checkout / branding with DialKit chrome, the existing revolved ceramic geometry, mold pieces and project cards. Only the required kit modules are vendored; their MIT license is beside this file.

Beats: welcome selects a collection item; forms selects the profile; molds opens a split mold; generator drags Belly from 40% to 68% while the same mug reshapes; projects saves the mug. These are user-paced scenes with a single persistent stage and window. Each gesture plays once and holds. Advancing, reversing and skipping retain that stage. A pending previous gesture cannot change the newly selected scene. Closing unmounts all animation work. Reduced motion presents completed results.

Look: app DialKit font, neutral surfaces, foreground and border tokens in light and dark, with terracotta on the ceramic forms. Desktop design 816 × 340; phone design 358 × 286. Phone drops secondary parameter rows and uses a horizontal control strip.

Captured in local Chrome / Chromium: desktop (1280 viewport) and phone (390 × 844), opening and payoff frames, dial-drag contact sheets, mold state sheets, project reduced-motion poster, and the entire real dashboard dialog. The standalone capture harness imports the same intro dialog and styles; it does not reimplement the demo. Artifacts are in ignored `output/playwright/stageshow/`.

Film / review findings and fixes:

- Initial translucent panel used a nonexistent surface token: mapped it to the app's opaque `--dk-glass-bg`.
- Window overflow was delegated to the host: the stage now owns its crop.
- Desktop satellite gutters differed: right and bottom now match the 24px gutter.
- Compact window and panel nearly touched the crop: gave the window a 16px gutter and matched the panel's bottom clearance.
- Phone close button overlapped the faux toolbar: reserved space above the stage in the actual dialog.
- Phone copy stretched into two equal rows: content now follows its natural height.
- Mold payoff reached beyond the crop: both source and molded form now share a smaller, aligned composition; the complete mold fits on desktop and phone.
- Captions repeated the tour copy and touched the object: removed them; empty measured targets give the cursor a resting place in clear canvas.
- Scaling the pressed button affected rolling-label measurements: press feedback now uses brightness without changing geometry.
- Final phone mold film and desktop dial film report `rehearsal passed`; reduced-motion project poster reports `no-issues-detected`. The recorder reported sampling gaps (the final phone mold recording had one interval over its 27ms threshold), so motion coverage is explicitly inconclusive rather than a proof of every frame. The sampled images were inspected.

Comparison review: unlike the gold's amount / button hierarchy, the ceramic silhouette leads, with the controls in support. The real product's profile and mold geometry make this specific to Playground Ceramics. The compact composition keeps the action readable rather than shrinking the desktop panel. The largest observed issues were crop and collisions; the fixes above address those frames.

Validation: the existing dashboard browser workflow was extended to cover persistent stage identity, rapid navigation during a drag, save completion, cleanup on close, compact layout, reduced-motion results and a visible phone CTA. Production build and the installed StageShow package's typecheck pass. React is a lazy-loaded tour-only chunk; the ordinary dashboard does not fetch it until the tour opens.

Not checked: physical mobile hardware, Safari / Firefox, a frame-perfect motion recording, or an independent human design review. No deployment was requested.
