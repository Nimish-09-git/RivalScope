const model = process.env.OLLAMA_MODEL || "qwen2.5:0.5b";
async function generate(prompt, format, request) {
  const response = await request(
    "http://" +
      (process.env.OLLAMA_HOST || "127.0.0.1:11434") +
      "/api/generate",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        format,
        options: {
          temperature: 0,
          num_predict: 190,
          num_ctx: 2048,
          num_thread: 4,
        },
      }),
      signal: AbortSignal.timeout(90000),
    },
  );
  if (!response.ok) throw Error("Model unavailable");
  return JSON.parse((await response.json()).response);
}
export async function choose(input, request = fetch) {
  if (
    !Array.isArray(input.options) ||
    input.options.length < 1 ||
    input.options.length > 4
  )
    throw Error("Bad plans");
  const prompt =
    "Choose ONE business plan for this fictional company. Maximize profit while pursuing its goal. Consider demand, liquidity and forecast errors. Classify the decision with one of the allowed short labels. Plan IDs start at zero. " +
    JSON.stringify({
      ...input,
      options: input.options.map((x, pick) => ({ pick, ...x })),
    });
  const { pick, summary } = await generate(
    prompt,
    {
      type: "object",
      properties: {
        pick: { type: "integer", enum: input.options.map((_, i) => i) },
        summary: {
          type: "string",
          enum: [
            "Protect cash",
            "Prioritize sales",
            "Balance inventory",
            "Invest in promotion",
            "Protect margin",
          ],
        },
      },
      required: ["pick", "summary"],
    },
    request,
  );
  if (
    !Number.isInteger(pick) ||
    !input.options[pick] ||
    typeof summary !== "string"
  )
    throw Error("Invalid selection");
  return { pick, summary: summary.slice(0, 220), model };
}
export async function analyst(input, request = fetch) {
  const topics = ["Margin", "Promotion", "Inventory", "Volume"];
  const { answer } = await generate(
    "Which metric should this analyst examine first? Pick one of Margin, Promotion, Inventory or Volume based on this question and fictional ledger. " +
      JSON.stringify(input),
    {
      type: "object",
      properties: { answer: { type: "string", enum: topics } },
      required: ["answer"],
    },
    request,
  );
  if (!topics.includes(answer)) throw Error("Invalid answer");
  return { answer, model };
}
