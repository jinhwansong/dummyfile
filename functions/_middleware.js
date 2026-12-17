export async function onRequest(context) {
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
