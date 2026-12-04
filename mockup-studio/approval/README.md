# Approved Studio pattern dimensions and artwork scale

Approved on 2026-12-04. The renderable V3.9.5 catalog is the baseline, including long-sleeve open and rib variants. V3.9.6 adds labels without changing this output. The check fixes 257 pattern-size-cuff combinations.

Use the visible pattern reference, such as `MW-R09-XL`, when asking for or documenting an edit. Only change the named pattern, size, and cuff. Do not change a shared chart or scale to fix one size. Preserve IDs, existing measurements and artwork transforms on other rows. A new size is not automatically approved; explicitly register its photo mapping, and do not regrade the original size order.

From the Studio directory, with Node and `@napi-rs/canvas` available, run:

```sh
node approval/check.cjs
```

This compares approved size rows, body and sleeve geometry, and artwork placement/scale in 2D, Preview and HQ against the snapshot. The test distinguishes both sleeve finishes, both views and the Flex proof toggle. It does not test colors, pixel-perfect seam masks or user artwork. For a later explicitly approved change, update only the named row after confirming the diff and checking the live render. Do not regenerate the baseline in bulk.

V3.9.7 authorizes a narrow exception for the 11 adult-collar models only (P01–P04 and R03–R09), all sizes in the new chart. Keep the prior approval snapshot intact. The new scoped chart and geometry snapshot lives in `adult-collar-chart-v397.json`; every other previous row must still match the original snapshot. The updated size rows are pending review, not silently re-approved.

V3.9.8 scopes a separate preview-only exception to adult Polo MW-P01–P04 (chooser and front/back workspace). The 44 reviewed preview signatures are in `polo-preview-v398.json`. Compare original HQ, 2D and sleeve-side transforms before amending this snapshot. Keep the original size chart and the prior adult collar snapshot intact.

V3.9.9 scopes preview-only L photo proportions and grading to adult Polo MW-P01–P04 for S, M, L and XL–6XL. The 36 current preview signatures are in `polo-preview-grade-v399.json`. SS and Free Size Preview and all actual production size rows, 2D/HQ and side views remain unchanged.

V3.9.10 changes only the reference silhouette for those same 36 previews to the supplied short-sleeve button-placket photo (MW-R05), without changing the per-size Preview grade. Current signatures: `polo-preview-placket-v310.json`. Previous snapshots remain archived.

V3.9.11 reduces only the on-screen front/back and card Preview length of MW-P01–P04 by 2 inches at every size, including SS and Free Size. Width, actual production chart, 2D/HQ and sleeve-side views remain unchanged. Current approved-exception preview signatures: `polo-preview-short-v311.json`.

V3.9.12 marks exactly 44 existing adult Polo MW-P01–P04 size rows Approved Size / Artwork Scale. Their V3.9.11 signatures are identical and now recorded as `adult-polo-approved-v312.json`. The seven raglan collar styles remain pending on V3.9.7, and future sizes do not inherit approval.
