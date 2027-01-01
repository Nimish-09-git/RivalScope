import { readFileSync as read, mkdirSync, writeFileSync } from "node:fs";
const source = (path) => read(path, "utf8");
const code =
  source("market.js").replace(/^export /gm, "") +
  "\n" +
  source("ui.js").replace(/^import [\s\S]*?from ["']\.\/market.js["'];?/, "");
const html = source("index.html")
  .replace(
    /<link[^>]*style.css[^>]*>/,
    () => "<style>" + source("style.css") + "</style>",
  )
  .replace(
    /<script[^>]*ui.js[^>]*><\/script>/,
    () => "<script>(()=>{" + code + "})();</script>",
  );
mkdirSync("dist", { recursive: true });
writeFileSync("dist/RivalScope.html", html);
