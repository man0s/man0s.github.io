import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    /** What the post is about, in words people search for. Used for the browser tab and search results only. */
    searchTitle: z.string().optional(),
    description: z.string(),
    date: z.coerce.date(),
    /** Lower case with dashes, as they become part of the URL. */
    tags: z.array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)).default([]),
    /** Picture for link previews, 1200 by 630. Without it the general one is used. */
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
