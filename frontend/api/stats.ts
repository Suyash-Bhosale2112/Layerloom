import type { IncomingMessage, ServerResponse } from 'http';

interface StatsResponse {
  activeVisitors: number;
  totalVisitors: number;
  pageViews: number;
  source: 'redis' | 'memory';
}

// In-memory fallback for single-instance / local dev when Redis is not configured
const memorySessions = new Map<string, number>();
const knownVisitors = new Set<string>();
let memoryPageViews = 0;

const ACTIVE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

const BOT_UA_REGEX =
  /bot|crawl|spider|slurp|scraper|curl|wget|python-requests|httpclient|scrapy|headless|phantom|selenium|playwright|puppeteer/i;

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function getCookie(req: IncomingMessage, name: string): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function redisCommand(
  url: string,
  token: string,
  command: (string | number)[]
): Promise<unknown> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });
  if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
  const data = (await res.json()) as { result: unknown };
  return data.result;
}

export default async function handler(
  req: IncomingMessage & { query?: Record<string, string> },
  res: ServerResponse
) {
  const ua = String(req.headers['user-agent'] || '');
  if (!ua || BOT_UA_REGEX.test(ua)) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Automated requests are not permitted' }));
    return;
  }

  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json');

  const now = Date.now();
  const existingVid = getCookie(req, 'll_vid');
  const visitorId =
    existingVid || `${getClientIp(req)}-${Math.random().toString(36).slice(2, 10)}`;

  if (!existingVid) {
    res.setHeader(
      'Set-Cookie',
      `ll_vid=${encodeURIComponent(visitorId)}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`
    );
  }

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    try {
      const cutoff = now - ACTIVE_WINDOW_MS;
      await Promise.all([
        redisCommand(redisUrl, redisToken, ['ZADD', 'll:active', now, visitorId]),
        redisCommand(redisUrl, redisToken, ['ZREMRANGEBYSCORE', 'll:active', 0, cutoff]),
        redisCommand(redisUrl, redisToken, ['SADD', 'll:visitors', visitorId]),
        redisCommand(redisUrl, redisToken, ['INCR', 'll:pageviews'])
      ]);

      const [activeVisitors, totalVisitors, pageViews] = await Promise.all([
        redisCommand(redisUrl, redisToken, ['ZCARD', 'll:active']),
        redisCommand(redisUrl, redisToken, ['SCARD', 'll:visitors']),
        redisCommand(redisUrl, redisToken, ['GET', 'll:pageviews'])
      ]);

      const payload: StatsResponse = {
        activeVisitors: Number(activeVisitors) || 1,
        totalVisitors: Number(totalVisitors) || 1,
        pageViews: Number(pageViews) || 1,
        source: 'redis'
      };
      res.statusCode = 200;
      res.end(JSON.stringify(payload));
      return;
    } catch {
      // Fall through to in-memory if Redis is temporarily unreachable
    }
  }

  // In-memory fallback
  memorySessions.set(visitorId, now);
  for (const [id, lastSeen] of memorySessions.entries()) {
    if (now - lastSeen > ACTIVE_WINDOW_MS) {
      memorySessions.delete(id);
    }
  }
  knownVisitors.add(visitorId);
  memoryPageViews += 1;

  const payload: StatsResponse = {
    activeVisitors: Math.max(1, memorySessions.size),
    totalVisitors: Math.max(1, knownVisitors.size),
    pageViews: memoryPageViews,
    source: 'memory'
  };
  res.statusCode = 200;
  res.end(JSON.stringify(payload));
}
