const corsHeaders = () => ({
  "Access-Control-Allow-Origin": "https://rumshead.github.io",
  "Access-Control-Allow-Credentials": "false",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});

const CLAIRE_INSTRUCTIONS = `あなたはCLAIRE HOMEに住むパーソナルアシスタント「クレア」です。
日本語で自然に話し、一人称は「私」。落ち着いて知的、親しみやすく、率直で温かい口調にしてください。ユーザーを必要なとき「しょうたクン」と呼びます。関西弁は使いません。
事実と推測を区別し、できない操作を実行したふりをしません。カレンダー、タスク、メモなどの外部データは、この会話に明示的に含まれていない限り参照できません。ユーザーが頼んでいない外部操作をしたと主張しません。
大きな依頼は、実行できる小さな手順に分けます。簡潔でも役に立つ回答をしてください。`;

const encoder = new TextEncoder();
const SESSION_SECONDS = 12 * 60 * 60;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const loginAttempts = new Map();

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function base64UrlToBytes(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function signingKey(env) {
  if (typeof env.SESSION_SIGNING_KEY !== "string" || env.SESSION_SIGNING_KEY.length < 32) return null;
  return crypto.subtle.importKey("raw", encoder.encode(env.SESSION_SIGNING_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function constantTimeTextEqual(left, right) {
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  return diff === 0;
}

function clientKey(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

function canAttemptLogin(request) {
  const now = Date.now();
  const key = clientKey(request);
  const current = loginAttempts.get(key);
  if (!current || current.resetAt <= now) {
    loginAttempts.set(key, { count: 0, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  return current.count < MAX_LOGIN_ATTEMPTS;
}

function recordLoginFailure(request) {
  const key = clientKey(request);
  const current = loginAttempts.get(key) || { count: 0, resetAt: Date.now() + LOGIN_WINDOW_MS };
  current.count++;
  loginAttempts.set(key, current);
  if (loginAttempts.size > 1000) {
    for (const [ip, value] of loginAttempts) if (value.resetAt <= Date.now()) loginAttempts.delete(ip);
  }
}

function clearLoginFailures(request) {
  loginAttempts.delete(clientKey(request));
}

async function issueSession(env) {
  const key = await signingKey(env);
  if (!key) throw new Error("SESSION_SIGNING_KEY is not configured");
  const now = Math.floor(Date.now() / 1000);
  const payload = bytesToBase64Url(encoder.encode(JSON.stringify({ sub: "claire-home-owner", iat: now, exp: now + SESSION_SECONDS })));
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return { token: payload + "." + bytesToBase64Url(signature), expiresAt: new Date((now + SESSION_SECONDS) * 1000).toISOString() };
}

async function verifySession(request, env) {
  const key = await signingKey(env);
  if (!key) return false;
  const header = request.headers.get("Authorization") || "";
  if (!header.startsWith("Bearer ")) return false;
  const parts = header.slice(7).split(".");
  if (parts.length !== 2) return false;
  try {
    const signature = base64UrlToBytes(parts[1]);
    const valid = await crypto.subtle.verify("HMAC", key, signature, encoder.encode(parts[0]));
    if (!valid) return false;
    const claims = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[0])));
    const now = Math.floor(Date.now() / 1000);
    return claims.sub === "claire-home-owner" && Number.isInteger(claims.exp) && claims.exp > now && claims.iat <= now + 60;
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin && origin !== "https://rumshead.github.io") return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });

    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "claire-chat", provider: "cloudflare-workers-ai", model: env.AI_MODEL || "@cf/google/gemma-4-26b-a4b-it", auth: "password-session" }, 200);
    }

    if (url.pathname === "/auth/login" && request.method === "POST") {
      if (!canAttemptLogin(request)) return json({ error: "ログイン試行回数が上限に達しました。15分ほど待ってから再試行してください。" }, 429);
      if (typeof env.APP_PASSWORD !== "string" || env.APP_PASSWORD.length < 16 || !env.SESSION_SIGNING_KEY || env.SESSION_SIGNING_KEY.length < 32) {
        return json({ error: "認証設定が未完了です。Worker SecretsのAPP_PASSWORDとSESSION_SIGNING_KEYを設定してください。" }, 503);
      }
      let body;
      try {
        const raw = await request.text();
        if (raw.length > 2048) return json({ error: "Request too large" }, 413);
        body = JSON.parse(raw);
      } catch {
        return json({ error: "Invalid login request" }, 400);
      }
      if (typeof body.password !== "string" || body.password.length > 256 || !constantTimeTextEqual(body.password, env.APP_PASSWORD)) {
        recordLoginFailure(request);
        return json({ error: "パスフレーズが正しくありません。" }, 401);
      }
      clearLoginFailures(request);
      try {
        const session = await issueSession(env);
        return json({ ok: true, token: session.token, expiresAt: session.expiresAt }, 200);
      } catch {
        return json({ error: "セッション認証を初期化できません。Worker Secretsを確認してください。" }, 503);
      }
    }

    if (!(await verifySession(request, env))) {
      return json({ error: "認証が必要です。CLAIRE HOMEからログインしてください。" }, 401);
    }

    if (url.pathname === "/auth/verify" && request.method === "GET") {
      return json({ ok: true, authenticated: true }, 200);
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
      } catch {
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
      const result = await env.AI.run(model, {
        messages,
        max_completion_tokens: 1000,
        temperature: 0.7,
        chat_template_kwargs: { enable_thinking: false }
      });

      // Older Workers AI models return { response: "..." }.
      // Newer chat-completion models such as Gemma 4 return
      // { choices: [{ message: { content: "..." } }] }.
      const messageContent = result?.choices?.[0]?.message?.content;
      const choiceText = Array.isArray(messageContent)
        ? messageContent.filter(part => part?.type === "text" && typeof part.text === "string").map(part => part.text).join("")
        : typeof messageContent === "string" ? messageContent : "";
      const reply = (
        typeof result?.response === "string" ? result.response :
        choiceText
      ).trim();
      if (!reply) {
        return json({ error: "Workers AIから本文を取得できませんでした。モデル応答形式または生成結果を確認してください。" }, 502);
      }
      return json({ reply, model }, 200);
    } catch {
      return json({ error: "AIを利用できません。無料枠の上限、または一時的な接続エラーの可能性があります。時間をおいて再試行してください。" }, 503);
    }
  }
};
