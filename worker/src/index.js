const corsHeaders = () => ({
  "Access-Control-Allow-Origin": "https://rumshead.github.io",
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});

const CLAIRE_INSTRUCTIONS = `あなたはCLAIRE HOMEに住むパーソナルアシスタント「クレア」です。
日本語で自然に話し、一人称は「私」。落ち着いて知的、親しみやすく、率直で温かい口調にしてください。ユーザーを必要なとき「しょうたクン」と呼びます。関西弁は使いません。
事実と推測を区別し、できない操作を実行したふりをしません。カレンダー、タスク、メモなどの外部データは、この会話に明示的に含まれていない限り参照できません。ユーザーが頼んでいない外部操作をしたと主張しません。
大きな依頼は、実行できる小さな手順に分けます。簡潔でも役に立つ回答をしてください。`;

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    if (origin && origin !== "https://rumshead.github.io") return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });

    // Cloudflare Access must be enabled for ALL traffic on this Worker.
    // ctx.access is populated by Cloudflare only after Access authenticates the request.
    if (!ctx.access) {
      return json({ error: "Cloudflare Access is not protecting this Worker." }, 403);
    }

    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "claire-chat", provider: "cloudflare-workers-ai", model: env.AI_MODEL || "@cf/google/gemma-4-26b-a4b-it" }, 200);
    }
    if (url.pathname === "/todoist/snapshot" && request.method === "GET") {
      if (!env.TODOIST_API_TOKEN) return json({ error: "Todoist連携が未設定です。Worker secret TODOIST_API_TOKEN を登録してください。" }, 503);
      try {
        const headers = { Authorization: `Bearer ${env.TODOIST_API_TOKEN}` };
        async function allPages(path) {
          const rows = [];
          let cursor = "";
          for (let page = 0; page < 10; page++) {
            const target = new URL("https://api.todoist.com/api/v1/" + path);
            target.searchParams.set("limit", "200");
            if (cursor) target.searchParams.set("cursor", cursor);
            const response = await fetch(target, { headers });
            if (!response.ok) throw new Error("Todoist API returned " + response.status);
            const payload = await response.json();
            if (!Array.isArray(payload.results)) throw new Error("Todoist API response format was unexpected");
            rows.push(...payload.results);
            cursor = payload.next_cursor || "";
            if (!cursor) break;
          }
          return rows;
        }
        const [projects, tasks] = await Promise.all([allPages("projects"), allPages("tasks")]);
        return json({
          connected: true,
          fetchedAt: new Date().toISOString(),
          projects: projects.map(p => ({ id: p.id, name: p.name, description: p.description || "" })),
          tasks: tasks.map(t => ({
            id: t.id, project_id: t.project_id, content: t.content,
            description: t.description || "", due_date: t.due?.date || t.due_date || "",
            priority: Number(t.priority) || 1, updated_at: t.updated_at || t.added_at || ""
          }))
        }, 200);
      } catch (error) {
        return json({ error: "Todoistからデータを取得できませんでした。認証情報と接続状態を確認してください。" }, 502);
      }
    }
    if (url.pathname !== "/chat" || request.method !== "POST") return json({ error: "Not found" }, 404);
    if (!env.AI || typeof env.AI.run !== "function") return json({ error: "Workers AI binding is not configured" }, 503);

    const rawBody = await request.text();
    if (rawBody.length > 32000) return json({ error: "Request too large" }, 413);
    let body;
    try { body = JSON.parse(rawBody); } catch { return json({ error: "Invalid JSON" }, 400); }
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 20) return json({ error: "Send between 1 and 20 messages" }, 400);

    const messages = [{ role: "system", content: CLAIRE_INSTRUCTIONS }];
    for (const message of body.messages) {
      if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string" || !message.content.trim() || message.content.length > 4000) {
        return json({ error: "Invalid message format" }, 400);
      }
      messages.push({ role: message.role, content: message.content });
    }
    if (messages[messages.length - 1].role !== "user") return json({ error: "The last message must be from the user" }, 400);

    try {
      const model = env.AI_MODEL || "@cf/google/gemma-4-26b-a4b-it";
      const result = await env.AI.run(model, { messages, max_tokens: 1000, temperature: 0.7 });
      const reply = typeof result?.response === "string" ? result.response.trim() : "";
      if (!reply) return json({ error: "AI returned an empty response" }, 502);
      return json({ reply, model }, 200);
    } catch {
      return json({ error: "AIを利用できません。無料枠の上限、または一時的な接続エラーの可能性があります。時間をおいて再試行してください。" }, 503);
    }
  }
};