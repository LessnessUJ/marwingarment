# Approved Studio pattern dimensions and artwork scale

Approved on 2026-12-04. The renderable V3.9.5 catalog is the baseline, including long-sleeve open and rib variants. V3.9.6 adds labels without changing this output. The check fixes 257 pattern-size-cuff combinations.

Use the visible pattern reference, such as `MW-R09-XL`, when asking for or documenting an edit. Only change the named pattern, size, and cuff. Do not change a shared chart or scale to fix one size. Preserve IDs, existing measurements and artwork transforms on other rows. A new size is not automatically approved; explicitly register its photo mapping, and do not regrade the original size order.

From the Studio directory, with Node and `@napi-rs/canvas` available, run:

```sh
node approval/check.cjs
```

This compares approved size rows, body and sleeve geometry, and artwork placement/scale in 2D, Preview and HQ against the snapshot. The test distinguishes both sleeve finishes, both views and the Flex proof toggle. It does not test colors, pixel-perfect seam masks or user artwork. For a later explicitly approved change, update only the named row after confirming the diff and checking the live render. Do not regenerate the baseline in bulk.
