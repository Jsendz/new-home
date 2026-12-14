import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
// Same schemas the website reads, so there's one source of truth.
import { schemaTypes } from "../sanity/schemas";

export default defineConfig({
  name: "new-home",
  title: "The Sweet Home Co.",
  projectId: "oh6dzeht",
  dataset: "production",
  plugins: [structureTool()],
  schema: { types: schemaTypes },
});
