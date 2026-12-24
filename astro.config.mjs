import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://ninobanjaluka.github.io",
  trailingSlash: "never",
  integrations: [
    mdx(),
    sitemap({ filter: (page) => !page.replace(/\/$/, "").endsWith("/dashboard") }),
  ],
  markdown: {
    shikiConfig: {
      theme: "github-dark",
      wrap: true,
    },
  },
});
