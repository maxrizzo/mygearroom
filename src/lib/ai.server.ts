/** Stream a strict-JSON Responses call through Lovable AI and return the parsed object. */
export async function aiJson<T>(opts: { name: string; schema: object; input: unknown[] }): Promise<{ result: T | null; error: string | null }> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { result: null, error: "AI isn't configured." };
  const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      stream: true,
      store: false,
      reasoning: { effort: "low" },
      text: { format: { type: "json_schema", name: opts.name, strict: true, schema: opts.schema } },
      input: opts.input,
    }),
  });
  if (!res.ok || !res.body) {
    console.error("AI failed", res.status, (await res.text().catch(() => "")).slice(0, 500));
    return {
      result: null,
      error: res.status === 402 ? "Out of AI credits — add credits to continue." : res.status === 429 ? "Too many requests — try again in a moment." : "The AI service didn't respond.",
    };
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const l of lines) {
      if (!l.startsWith("data:")) continue;
      const p = l.slice(5).trim();
      if (!p || p === "[DONE]") continue;
      try {
        const ev = JSON.parse(p);
        if (ev.type === "response.output_text.delta") text += ev.delta;
        if (ev.type === "response.failed" || ev.type === "error") return { result: null, error: "The AI request failed." };
      } catch { /* partial line */ }
    }
  }
  try {
    return { result: JSON.parse(text) as T, error: null };
  } catch {
    return { result: null, error: "The AI returned an unreadable answer." };
  }
}
