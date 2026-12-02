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
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "https://rumshead.github.io";
    if (origin && origin !== allowed) return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(allowed) });
    }

    const url = new URL(request.url);
    const auth = request.headers.get("Authorization") || "";
    const token = env.CLAIRE_APP_TOKEN || "";

    if (url.pathname === "/health" && request.method === "GET") {
      if (!token || !safeEqual(auth, "Bearer " + token)) {
        return json({ ok: false, error: "Unauthorized" }, 401, allowed);
      }
      return json({
        ok: true,
        service: "claire-chat",
        provider: "cloudflare-workers-ai",
        model: env.AI_MODEL || "@cf/google/gemma-4-26b-a4b-it"
      }, 200, allowed);
    }

    if (url.pathname !== "/chat" || request.method !== "POST") {
      return json({ error: "Not found" }, 404, allowed);
    }
    if (!token || !safeEqual(auth, "Bearer " + token)) {
      return json({ error: "Unauthorized" }, 401, allowed);
    }
    if (!env.AI || typeof env.AI.run !== "function") {
      return json({ error: "Workers AI binding is not configured" }, 503, allowed);
    }

    const rawBody = await request.text();
    if (rawBody.length > 32000) return json({ error: "Request too large" }, 413, allowed);

    let body;
    try { body = JSON.parse(rawBody); }
    catch { return json({ error: "Invalid JSON" }, 400, allowed); }

    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 20) {
      return json({ error: "Send between 1 and 20 messages" }, 400, allowed);
    }

    const messages = [{ role: "system", content: CLAIRE_INSTRUCTIONS }];
    for (const message of body.messages) {
      if (!message || !["user", "assistant"].includes(message.role) ||
          typeof message.content !== "string" || !message.content.trim() ||
          message.content.length > 4000) {
        return json({ error: "Invalid message format" }, 400, allowed);
      }
      messages.push({ role: message.role, content: message.content });
    }
    if (messages[messages.length - 1].role !== "user") {
      return json({ error: "The last message must be from the user" }, 400, allowed);
    }

    try {
      const model = env.AI_MODEL || "@cf/google/gemma-4-26b-a4b-it";
      const result = await env.AI.run(model, {
        messages,
        max_tokens: 1000,
        temperature: 0.7
      });
      const reply = typeof result?.response === "string" ? result.response.trim() : "";
      if (!reply) return json({ error: "AI returned an empty response" }, 502, allowed);
      return json({ reply, model }, 200, allowed);
    } catch {
      // Free allocation exhaustion fails closed: no paid fallback or automatic upgrade.
      return json({
        error: "AIを利用できません。無料枠の上限、または一時的な接続エラーの可能性があります。時間をおいて再試行してください。"
      }, 503, allowed);
    }
  }
};
