import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const port = Number(process.env.PORT || 4173);
const model = process.env.OLLAMA_MODEL || "llama3.2:3b";
export async function choose(input, request = fetch) {
  const prompt =
    'You manage one company in a fictional competitive market. Select a feasible plan that fits the stated goal given recent performance, competitor prices and current costs. Consider future brand benefits and liquidity. Return only JSON {"pick":0,"summary":"short business justification"}. pick is a zero-based index into options. ' +
    JSON.stringify(input);
  const response = await request("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      prompt,
      stream: false,
      format: "json",
      options: { temperature: 0, num_predict: 140 },
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw Error("Model unavailable");
  const { pick, summary } = JSON.parse((await response.json()).response);
  if (
    !Number.isInteger(pick) ||
    !input.options[pick] ||
    typeof summary !== "string"
  )
    throw Error("Invalid selection");
  return { pick, summary: summary.slice(0, 220) };
}
const files = {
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
      req.url === "/decide" &&
      req.method === "POST" &&
      req.headers.origin === "http://" + req.headers.host &&
      req.headers["content-type"] === "application/json"
    ) {
      let text = "";
      for await (const chunk of req) {
        text += chunk;
        if (text.length > 12000) throw Error("Input too large");
      }
      const result = await choose(JSON.parse(text));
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
  server.listen(port, "127.0.0.1", () =>
    console.log("RivalScope at http://127.0.0.1:" + port),
  );
