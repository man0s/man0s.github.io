import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getPosts } from "../posts";

export async function GET(context: APIContext) {
  return rss({
    title: "Emmanouil “Manos” Katefidis",
    description: "Notes on cloud platforms and side projects.",
    site: context.site!,
    items: (await getPosts()).map(({ id, data }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.date,
      link: `/blog/${id}/`,
    })),
  });
}
