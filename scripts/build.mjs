import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { build } from "vite";

await build({
  configFile: false,
  root: process.cwd(),
  base: "./",
});

const root = process.cwd();
const indexPath = join(root, "dist", "index.html");
const html = await readFile(indexPath, "utf8");
const scriptMatch = html.match(/<script type="module" crossorigin src="(.+?)"><\/script>/);
const styleMatch = html.match(/<link rel="stylesheet" crossorigin href="(.+?)">/);

if (scriptMatch && styleMatch) {
  const scriptPath = join(dirname(indexPath), scriptMatch[1]);
  const stylePath = join(dirname(indexPath), styleMatch[1]);
  const [script, style] = await Promise.all([readFile(scriptPath, "utf8"), readFile(stylePath, "utf8")]);
  const safeScript = script.replace(/<\/script/gi, "<\\/script");
  const standalone = html
    .replace(styleMatch[0], `<style>\n${style}\n</style>`)
    .replace(scriptMatch[0], `<script type="module">\n${safeScript}\n</script>`);
  await writeFile(join(root, "dist", "volunteer-explorer.html"), standalone, "utf8");
}
