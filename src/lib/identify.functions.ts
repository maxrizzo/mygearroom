import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CATEGORIES, LAYER_TYPES, SPORTS } from "./gear";

export type Identified = {
  found: boolean;
  name: string | null;
  brand: string | null;
  model: string | null;
  category: (typeof CATEGORIES)[number] | null;
  sports: (typeof SPORTS)[number][];
  weight_g: number | null;
  layer_type: (typeof LAYER_TYPES)[number] | null;
  temp_min: number | null;
  temp_max: number | null;
  waterproof: boolean | null;
  windproof: boolean | null;
  barcode: string | null;
  notes: string | null;
};

const nul = (t: object) => ({ anyOf: [t, { type: "null" }] });
const schema = {
  type: "object",
  additionalProperties: false,
  required: ["found", "name", "brand", "model", "category", "sports", "weight_g", "layer_type", "temp_min", "temp_max", "waterproof", "windproof", "barcode", "notes"],
  properties: {
    found: { type: "boolean" },
    name: nul({ type: "string" }),
    brand: nul({ type: "string" }),
    model: nul({ type: "string" }),
    category: nul({ type: "string", enum: [...CATEGORIES] }),
    sports: { type: "array", items: { type: "string", enum: [...SPORTS] } },
    weight_g: nul({ type: "number" }),
    layer_type: nul({ type: "string", enum: [...LAYER_TYPES] }),
    temp_min: nul({ type: "number" }),
    temp_max: nul({ type: "number" }),
    waterproof: nul({ type: "boolean" }),
    windproof: nul({ type: "boolean" }),
    barcode: nul({ type: "string" }),
    notes: nul({ type: "string" }),
  },
};

const PROMPT = `You identify outdoor gear from a photo for a personal gear catalogue.
The photo shows either the product itself, its label/tag, or its barcode (UPC/EAN).
If a barcode is visible, read its digits exactly and use them plus any visible text to identify the product.
Fill: a short item name (e.g. "Nano Puff Hoody"), brand, model, category, which sports it suits, the manufacturer's listed weight per unit in grams if you know it,
and for clothing/footwear the layer type, a comfortable temperature range in °C, and waterproof/windproof.
Use null for anything you are not reasonably sure about — never guess a weight. found=false if you cannot tell what it is.
notes: one short line with key specs (fill, material, size) if visible, else null.`;

export const identifyGear = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { image: string }) => {
    if (!d?.image?.startsWith("data:image/") || d.image.length > 8_000_000) throw new Error("Invalid image");
    return d;
  })
  .handler(async ({ data }): Promise<{ result: Identified | null; error: string | null }> => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) return { result: null, error: "Photo recognition isn't configured." };
    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "fetch" },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        stream: true,
        store: false,
        reasoning: { effort: "low" },
        text: { format: { type: "json_schema", name: "gear", strict: true, schema } },
        input: [
          { role: "system", content: PROMPT },
          { role: "user", content: [{ type: "input_text", text: "Identify this item." }, { type: "input_image", image_url: data.image }] },
        ],
      }),
    });
    if (!res.ok || !res.body) {
      const body = await res.text().catch(() => "");
      console.error("identify failed", res.status, body.slice(0, 500));
      const msg =
        res.status === 402 ? "Out of AI credits — add credits to keep using photo recognition." :
        res.status === 429 ? "Too many requests — try again in a moment." :
        "Couldn't recognise the photo right now.";
      return { result: null, error: msg };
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
          if (ev.type === "response.failed" || ev.type === "error") return { result: null, error: "Couldn't recognise the photo right now." };
        } catch { /* partial */ }
      }
    }
    try {
      return { result: JSON.parse(text) as Identified, error: null };
    } catch {
      return { result: null, error: "Couldn't recognise the photo." };
    }
  });
