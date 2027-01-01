import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://man0s.github.io",
  // The two apps live in their own repositories, but under this address, so the sitemap can list them too.
  integrations: [sitemap({ filter: (page) => !page.includes("/blog/tags/"), customPages: ["https://man0s.github.io/kaimaki/", "https://man0s.github.io/calchas/"] })],
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Archivo",
      cssVariable: "--font-archivo",
      fallbacks: ["system-ui", "sans-serif"],
      options: {
        variants: [
          {
            src: ["./src/assets/fonts/archivo.woff2"],
            weight: "100 900",
            stretch: "62% 125%",
            style: "normal",
          },
        ],
      },
    },
  ],
});
