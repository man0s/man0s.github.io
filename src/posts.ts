import { getCollection, type CollectionEntry } from "astro:content";

/** Published posts, newest first. Drafts show up in `npm run dev` only. */
export async function getPosts() {
  const posts = await getCollection("blog", ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Counts the words people read, not the markup and scripts of diagrams. */
export const readingMinutes = (post: CollectionEntry<"blog">) => {
  const text = (post.body ?? "").replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, " ");
  return Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));
};
