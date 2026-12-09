/**
 * Contact-form relay: website -> this Worker -> Discord webhook.
 * The webhook URL stays secret here; the browser only ever sees this Worker's URL.
 *
 * Protections:
 *  - Origin allowlist (stops other websites' visitors from using it through their browsers)
 *  - Field validation + size caps
 *  - Honeypot field: bots that fill it get a fake "ok"
 *  - 1 message per visitor per RATE_LIMIT_SECONDS, keyed by a salted hash of the IP (raw IPs are never stored)
 *  - Discord mentions disabled, so "@everyone" in a message can't ping the server
 */

interface Env {
  RATE_LIMIT: KVNamespace;
  DISCORD_WEBHOOK_URL: string;
  IP_HASH_SALT: string;
  ALLOWED_ORIGINS: string;
  RATE_LIMIT_SECONDS: string;
}

type Payload = {
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  website: string;
};

const LIMITS = { firstName: 100, lastName: 100, email: 200, subject: 200, message: 4000 } as const;
const MAX_BODY_BYTES = 16_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? '';
    const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
    const originAllowed = allowedOrigins.includes(origin);
    const cors: Record<string, string> = originAllowed
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        }
      : { Vary: 'Origin' };

    const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', ...cors, ...extra },
      });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: originAllowed ? 204 : 403, headers: cors });
    }
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
    if (!originAllowed) return json(403, { error: 'origin_not_allowed' });

    const declaredLength = Number(request.headers.get('Content-Length') ?? 0);
    if (declaredLength > MAX_BODY_BYTES) return json(413, { error: 'too_large' });

    let raw: unknown;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return json(413, { error: 'too_large' });
      raw = JSON.parse(text);
    } catch {
      return json(400, { error: 'invalid_json' });
    }

    const parsed = validate(raw);
    if (!parsed.ok) return json(400, { error: 'invalid_fields', fields: parsed.fields });
    const data = parsed.data;

    // Honeypot filled: pretend success so the bot moves on
    if (data.website) return json(200, { ok: true });

    const windowSeconds = Math.max(60, Number(env.RATE_LIMIT_SECONDS) || 7200);
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const key = `ip:${await sha256Hex(`${env.IP_HASH_SALT}:${ip}`)}`;
    const now = Date.now();

    const previous = await env.RATE_LIMIT.get<{ until: number }>(key, 'json');
    if (previous && previous.until > now) {
      const retryAfter = Math.ceil((previous.until - now) / 1000);
      return json(429, { error: 'rate_limited', retryAfter }, { 'Retry-After': String(retryAfter) });
    }

    const delivered = await sendToDiscord(env.DISCORD_WEBHOOK_URL, data);
    if (!delivered) return json(502, { error: 'delivery_failed' });

    // Only count messages that actually arrived
    await env.RATE_LIMIT.put(key, JSON.stringify({ until: now + windowSeconds * 1000 }), {
      expirationTtl: windowSeconds,
    });

    return json(200, { ok: true, retryAfter: windowSeconds });
  },
} satisfies ExportedHandler<Env>;

function validate(raw: unknown): { ok: true; data: Payload } | { ok: false; fields: string[] } {
  const input = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const str = (name: string) => (typeof input[name] === 'string' ? (input[name] as string).trim() : '');

  const data: Payload = {
    firstName: str('firstName'),
    lastName: str('lastName'),
    email: str('email'),
    subject: str('subject'),
    message: str('message'),
    website: str('website'),
  };

  const bad = (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).filter(
    (name) => data[name].length === 0 || data[name].length > LIMITS[name],
  );
  if (!bad.includes('email') && !EMAIL_RE.test(data.email)) bad.push('email');

  return bad.length ? { ok: false, fields: bad } : { ok: true, data };
}

async function sendToDiscord(webhookUrl: string, data: Payload): Promise<boolean> {
  const body = {
    username: 'Website contact form',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: data.subject.slice(0, 256),
        description: data.message.slice(0, 4096),
        color: 0xc9b99a,
        fields: [
          { name: 'From', value: `${data.firstName} ${data.lastName}`.slice(0, 1024), inline: true },
          { name: 'Email', value: data.email.slice(0, 1024), inline: true },
        ],
        timestamp: new Date().toISOString(),
      },
    ],
  };

  try {
    const res = await fetch(`${webhookUrl}?wait=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
