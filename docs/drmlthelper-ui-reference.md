# drmLThelper — approved dashboard reference (design contract)

Source: user's approved final dark navy portrait reference, with **drmLThelper** replacing OzonKB, no home icon in the left rail and **no preselected** technologist guide card. This is a design reference, not a claim that the generated mockup was a real screenshot of a deployed site.

1. Header: drmLThelper logo marked as selected **only** on dashboard; quick links СУС, МУС, Scan it, Потоки, Граф; theme toggle and rail expand control.
2. Left rail: reference guide, terms/abbreviations, FAQ, other directories, knowledge and educational navigation; no home icon. Expanded rail provides all legacy SPA sections.
3. Main: Панель управления; global search, four verified knowledge counters, six work-tool cards, four neutral directory cards, local education progress and statistics, recent documentation material.
4. Footer: learning-mode label, current route, factual counts, local learning state, UI and KB versions, real Git revision **when verified**, time with seconds and honest provenance of CI checkout or unavailable build time.
5. Visual style: dark navy panels, cyan/blue accents, compact cards, adaptive spacing and fixed header/footer with independently scrolling content. Light theme is explicitly supported and should maintain contrast.
6. Never show illustrative values from the concept art (for example 37% course completion or 21 January 2025) as real state; live metrics and timestamps must come from real sources.

### Acceptance evidence

`spa-test.cjs` validates route/navigation state, colors by theme, persistent theme selection, page geometry, no iframe/horizontal overflow, real source metadata when generated and independent content-area scrolling. It captures real browser screenshots at 1440, 768, 390 and 320 CSS pixels and stores them in the browser CI artifact. Visual/pixel-perfect review against the original concept art remains a separate manual review; passing these contracts does **not** alone establish pixel-perfect similarity.
