import { docsAllowed, docsHeaders, forbidden } from '@/lib/docs';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  if (!docsAllowed(request)) return forbidden();
  const key = new URL(request.url).searchParams.get('key') ?? '';
  const specUrl = `/openapi.json${key ? `?key=${encodeURIComponent(key)}` : ''}`;
  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="robots" content="noindex" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Uberli Secret API – Docs</title>
    <style>html,body,#app{height:100%;margin:0}</style>
  </head>
  <body>
    <div id="app"></div>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
    <script>
      Scalar.createApiReference('#app', {
        theme: 'purple',
        layout: 'modern',
        darkMode: true,
        hideDownloadButton: false,
        url: ${JSON.stringify(specUrl)}
      });
    </script>
  </body>
</html>`;
  return new Response(html, {
    headers: { ...docsHeaders, 'Content-Type': 'text/html; charset=utf-8' },
  });
}
