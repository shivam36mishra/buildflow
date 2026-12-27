// BuildFlow intentionally remains an online, authenticated workspace.
// No Cache Storage, background sync, API interception, credential storage,
// or cached private page snapshots. Only navigation network errors receive
// a generic offline notice, generated without loading external resources.
const offlinePage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#101720">
  <title>BuildFlow — Offline</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; background: #f3f5f0; color: #202b25; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; }
    main { box-sizing: border-box; width: 100%; max-width: 420px; padding: 32px; background: #fff; border: 1px solid #dde4dc; border-radius: 16px; }
    .brand { font-size: 21px; font-weight: 700; color: #286c56; }
    h1 { font-size: 26px; line-height: 1.2; margin: 24px 0 12px; }
    p { font-size: 15px; line-height: 1.6; color: #65736a; }
    a { display: inline-block; margin-top: 12px; padding: 12px 18px; border-radius: 8px; color: white; background: #286c56; font-weight: 600; text-decoration: none; }
    a:focus-visible { outline: 2px solid #286c56; outline-offset: 4px; }
  </style>
</head>
<body>
  <main>
    <div class="brand">BuildFlow</div>
    <h1>You're offline</h1>
    <p>Reconnect to the internet to securely access your workspace. Projects and other records are not stored offline.</p>
    <a href="/">Try again</a>
  </main>
</body>
</html>`;

self.addEventListener("install", (event) => {
  // There is no cached application shell, so activation cannot mix versions.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  const pathname = url.pathname.toLowerCase();
  // All non-navigation traffic (especially API auth and CRUD) goes straight
  // to the browser's network stack. Never substitute offline HTML for an API.
  if (request.method !== "GET" || request.mode !== "navigate" ||
      url.origin !== self.location.origin ||
      pathname === "/api" || pathname.startsWith("/api/")) {
    return;
  }
  event.respondWith(fetch(request).catch(() => new Response(offlinePage, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      "X-Content-Type-Options": "nosniff"
    }
  })));
});
