const legacyTabs = new Map([
  ['file', '/tools/dummy-file/'],
  ['text', '/tools/dummy-text/'],
  ['data', '/tools/test-data/'],
  ['list', '/tools/sample-files/'],
]);

const toolSlugs = new Set([
  'clean-archive', 'cleanspace-finder', 'color-access-guard', 'document-cleaner',
  'dummy-file', 'dummy-text', 'easyread-companion', 'faceshield-local',
  'meta-cleaner', 'safe-pdf', 'safe-qr-linkcheck', 'sample-files', 'test-data',
]);

function legacyDestination(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  const url = new URL(request.url);
  // A copied share link can leave tracking fields in the path instead of the query.
  const share = url.pathname.match(/^(\/(?:en\/)?tools\/([a-z-]+)\/)&(?:ss=fb|ct=ga)(?:&[^/]*)?$/);
  const repair = share && toolSlugs.has(share[2]);
  if (repair) url.pathname = share[1];
  const target = legacyTabs.get(url.searchParams.get('tab'));
  if (!target) return repair ? url.href : undefined;
  const path = url.pathname.replace(/^\/en(?=\/|$)/, '').replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  if (path !== '/' && ![...legacyTabs.values()].includes(path)) return repair ? url.href : undefined;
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
