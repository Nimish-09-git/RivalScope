import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const port = Number(process.env.PORT || 4173);
import { choose, analyst } from "./agent.js";
export { choose };
const files = {
  "/research.js": "research.js",
  "/evidence.js": "evidence.js",
  "/": "index.html",
  "/market.js": "market.js",
  "/ui.js": "ui.js",
  "/style.css": "style.css",
  "/index.html": "index.html",
};
export const server = createServer(async (req, res) => {
  try {
    if (
      !["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host)
    ) {
      res.writeHead(403).end();
      return;
    }
    if (
      ["/decide", "/analyst"].includes(req.url) &&
      req.method === "POST" &&
      req.headers.origin === "http://" + req.headers.host &&
      req.headers["content-type"] === "application/json"
    ) {
      let text = "";
      for await (const chunk of req) {
        text += chunk;
        if (text.length > 12000) throw Error("Input too large");
      }
      const result = await (req.url === "/decide" ? choose : analyst)(
        JSON.parse(text),
      );
      res
        .writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify(result));
      return;
    }
    if (!Object.hasOwn(files, req.url)) {
      res.writeHead(404).end();
      return;
    }
    const file = files[req.url];
    const body = await readFile(new URL(file, import.meta.url));
    res
      .writeHead(200, {
        "Content-Type": file.endsWith(".html")
          ? "text/html; charset=utf-8"
          : file.endsWith(".js")
            ? "text/javascript"
            : "text/css",
      })
      .end(body);
  } catch {
    res.writeHead(503).end("Model unavailable or response invalid");
  }
});
if (process.argv[1] === fileURLToPath(import.meta.url))
  server.listen(
    port,
    process.env.CONTAINER === "1" ? "0.0.0.0" : "127.0.0.1",
    () => console.log("RivalScope at http://127.0.0.1:" + port),
  );
