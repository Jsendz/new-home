import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: { projectId: "oh6dzeht", dataset: "production" },
  studioHost: "thesweethome",
  vite: {
    // The shared schemas live outside this folder (../sanity/schemas) and
    // import "sanity", which would otherwise resolve to the website's older
    // copy. Dedupe forces this studio's version everywhere.
    resolve: { dedupe: ["sanity", "@sanity/ui", "react", "react-dom", "styled-components"] },
    server: { fs: { allow: [".."] } },
  },
});
