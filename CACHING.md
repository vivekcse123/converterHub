# Static asset caching

`vercel.json` carries no comments (Vercel rejects unknown keys in `headers`
entries), so the reasoning for each rule lives here.

## Where production is actually served from

`apnaconverter.com` is served by **Vercel**, confirmed from response headers
(`server: Vercel`, `x-vercel-cache: HIT`). The `Dockerfile` and `nginx.conf` in
this repo are **not** used by production. `nginx.conf` already sets correct
immutable caching — it simply never runs, which is why production was shipping
`max-age=0` despite that file looking right.

Vercel also serves Brotli (`content-encoding: br`) automatically, so no
compression configuration is needed here.

Note that the Node SSR server (`server.ts`, `@angular/ssr`) does not run on
Vercel either: a request to an unprerendered dynamic route such as
`/p/<username>` returns the same 139,671-byte shell as `/`, i.e. the SPA
fallback. Production is the prerendered browser build plus client-side routing.

## The rules

### Hashed bundles → `max-age=31536000, immutable`

Every `.js` and `.css` file this build emits is content-hashed
(`outputHashing: "all"` in `angular.json`) and lives at the output root —
verified against a production build: 147 `chunk-<HASH>.js` files plus
`main-`, `polyfills-` and `styles-`, with no unhashed `.js`/`.css` anywhere in
the tree. A new deploy changes the filename, so a stale response is impossible
and invalidation is automatic.


The rule matches the emitted filename shape specifically
(`chunk-`/`main-`/`polyfills-`/`styles-` + hash) rather than every
`.js`/`.css` path. `immutable` cannot be recalled from a browser that has
already cached it — only a filename change fixes a mistake — so the pattern is
deliberately narrow. A file that does not match simply keeps Vercel's default
revalidating header, which is the safe direction to fail in.

**Verify after the first deploy**, because `vercel.json` semantics only apply
on Vercel:

```
curl -sI https://www.apnaconverter.com/<a chunk filename> | grep -i cache-control
# expect: cache-control: public, max-age=31536000, immutable
```

Before this rule, Vercel's default `public, max-age=0, must-revalidate` applied
to bundles too, so a returning visitor issued a revalidation request for every
chunk on every page load.

### `/assets/(.*)` → `max-age=86400, stale-while-revalidate=604800`

The icons and `site.webmanifest` have stable, unhashed filenames, so they are
deliberately **not** immutable — `favicon.svg` has already been replaced once
(it was a 2.8 MB PNG embedded in an SVG). A day of browser cache keeps them off
the critical path, and a week of `stale-while-revalidate` means a redeploy
propagates without a blocking fetch.

### HTML is intentionally not listed

Prerendered `index.html` documents keep Vercel's default
`public, max-age=0, must-revalidate`. That is what makes a deploy visible
immediately: the HTML is always revalidated, and it references the new hashed
bundle filenames.
