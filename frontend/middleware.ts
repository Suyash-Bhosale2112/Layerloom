const BLOCKED_UA =
  /scrapy|httrack|wget|curl|python-requests|python-urllib|aiohttp|httpx|go-http-client|java\/|libwww-perl|aria2|masscan|nikto|sqlmap/i;

export const config = {
  matcher: ['/((?!_next/static|favicon.ico).*)']
};

export default function middleware(request: Request): Response | undefined {
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BLOCKED_UA.test(ua)) {
    return new Response(
      JSON.stringify({ error: 'Access denied: automated scraping or bulk downloading is blocked.' }),
      {
        status: 403,
        headers: {
          'Content-Type': 'application/json',
          'X-Robots-Tag': 'noindex, nofollow',
          'X-Content-Type-Options': 'nosniff'
        }
      }
    );
  }

  // Enforce same-origin protection on API endpoints
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/') && request.method !== 'GET') {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    if (origin && host && !origin.includes(host)) {
      return new Response(
        JSON.stringify({ error: 'Forbidden: cross-origin write requests are blocked.' }),
        {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
  }

  return undefined;
}
