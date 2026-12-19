const legacyTabs = new Map([
  ['file', '/tools/dummy-file/'],
  ['text', '/tools/dummy-text/'],
  ['data', '/tools/test-data/'],
  ['list', '/tools/sample-files/'],
]);

function legacyDestination(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  const url = new URL(request.url);
  const target = legacyTabs.get(url.searchParams.get('tab'));
  if (!target) return;
  const path = url.pathname.replace(/^\/en(?=\/|$)/, '').replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  if (path !== '/' && ![...legacyTabs.values()].includes(path)) return;
  url.pathname = (/^\/en(?:\/|$)/.test(url.pathname) ? '/en' : '') + target;
  url.searchParams.delete('tab');
  return url.href;
}

export async function onRequest(context) {
  const destination = legacyDestination(context.request);
  if (destination) return Response.redirect(destination, 301);

  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('text/html')) return response;

  const country = String(context.request.cf?.country || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(country) || country === 'XX') return response;

  // Never override static <html lang="ko|en"> on fixed bilingual URLs (/ vs /en/).
  // Only expose CF-IPCountry via data-country for optional client hints.
  const rewritten = new HTMLRewriter()
    .on('html', {
      element(el) {
        el.setAttribute('data-country', country);
      },
    })
    .transform(response);

  const headers = new Headers(rewritten.headers);
  const vary = headers.get('Vary');
  if (!vary) headers.set('Vary', 'CF-IPCountry');
  else if (!vary.toLowerCase().includes('cf-ipcountry')) headers.set('Vary', `${vary}, CF-IPCountry`);

  return new Response(rewritten.body, {
    status: rewritten.status,
    statusText: rewritten.statusText,
    headers,
  });
}
