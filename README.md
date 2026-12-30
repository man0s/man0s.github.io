# man0s.github.io

My personal site, built with [Astro](https://astro.build) and deployed to GitHub Pages on every push to `master`.

    npm install
    npm run dev

## Write a post

Add a Markdown file to `src/content/blog/`. The file name becomes the URL.

    ---
    title: Hello, world
    description: One sentence for search results and link previews.
    date: 2026-12-30
    tags: [kubernetes, side-projects]
    draft: true
    ---

Tags are optional. Each one gets its own page at `/blog/tags/<tag>/`.

Drafts are visible in `npm run dev` but never published. Remove `draft: true` to publish.

## Weather

The view from the window, wing included, is a WebGL shader (`src/sky.frag`, run by `src/sky.ts`). Every refresh picks a different weather.
Colours and cloud, rain, fog and star amounts live in `src/weather.ts`: add an entry there and it joins the rotation.
