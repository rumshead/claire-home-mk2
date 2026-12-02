const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});

const CLAIRE_INSTRUCTIONS = `あなたはCLAIRE HOMEに住むパーソナルアシスタント「クレア」です。
日本語で自然に話し、一人称は「私」。落ち着いて知的、親しみやすく、率直で温かい口調にしてください。ユーザーを必要なとき「しょうたクン」と呼びます。関西弁は使いません。
事実と推測を区別し、できない操作を実行したふりをしません。カレンダー、タスク、メモなどの外部データは、この会話に明示的に含まれていない限り参照できません。ユーザーが頼んでいない外部操作をしたと主張しません。
大きな依頼は、実行できる小さな手順に分けます。簡潔でも役に立つ回答をしてください。`;

function json(data, status, origin) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function extractText(payload) {
  if (typeof payload.output_text === "string") return payload.output_text;
  const parts = [];
  for (const item of payload.output || []) {
    if (item.type === "message") {
      for (const content of item.content || []) {
        if (content.type === "output_text" && typeof content.text === "string") parts.push(content.text);
      }
    }
  }
  return parts.join("\n").trim();
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "https://rumshead.github.io";
    if (origin && origin !== allowed) return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(allowed) });

    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      const auth = request.headers.get("Authorization") || "";
      if (!safeEqual(auth, "Bearer " + env.CLAIRE_APP_TOKEN)) return json({ ok: false, error: "Unauthorized" }, 401, allowed);
      return json({ ok: true, service: "claire-chat", model: env.OPENAI_MODEL || "gpt-6.2-astra" }, 200, allowed);
    }
    if (url.pathname !== "/chat" || request.method !== "POST") return json({ error: "Not found" }, 404, allowed);

    const auth = request.headers.get("Authorization") || "";
    if (!env.CLAIRE_APP_TOKEN || !safeEqual(auth, "Bearer " + env.CLAIRE_APP_TOKEN)) return json({ error: "Unauthorized" }, 401, allowed);
    if (!env.OPENAI_API_KEY) return json({ error: "Server AI key is not configured" }, 503, allowed);

    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > 32000) return json({ error: "Request too large" }, 413, allowed);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, allowed); }
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 20) return json({ error: "Send between 1 and 20 messages" }, 400, allowed);

    const messages = [];
    for (const message of body.messages) {
      if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string" || !message.content.trim() || message.content.length > 4000) {
        return json({ error: "Invalid message format" }, 400, allowed);
      }
      messages.push({ role: message.role, content: message.content });
    }
    if (messages[messages.length - 1].role !== "user") return json({ error: "The last message must be from the user" }, 400, allowed);

    try {
      const upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6.2-astra",
          instructions: CLAIRE_INSTRUCTIONS,
          input: messages,
          max_output_tokens: 1200,
          store: false
        })
      });
      const payload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        // Do not expose provider response bodies or credentials to the browser.
        return json({ error: upstream.status === 429 ? "AI利用上限またはレート制限に達しました" : "AIサービスへの接続に失敗しました" }, upstream.status === 429 ? 429 : 502, allowed);
      }
      const reply = extractText(payload);
      if (!reply) return json({ error: "AI returned an empty response" }, 502, allowed);
      return json({ reply }, 200, allowed);
    } catch {
      return json({ error: "AI service is temporarily unavailable" }, 502, allowed);
    }
  }
};
