// invisiblecity.co.kr Worker: 블로그 정적 파일은 그대로 내보내고(ASSETS),
// /nimby/·/factory/ 아래 요청만 각 앱(같은 계정의 정적 Worker)으로 넘겨 같은 도메인에서 보이게 한다.
// 블로그 정적 파일의 같은 헤더는 public/_headers 에 있다. 새 CDN·지도·광고 출처를 쓰면 두 곳의 CSP 에 더한다.
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://www.googletagmanager.com https://*.googlesyndication.com https://*.google.com https://*.doubleclick.net https://*.gstatic.com https://*.google-analytics.com https://*.adtrafficquality.google https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://unpkg.com https://static.cloudflareinsights.com https://*.naver.com https://*.naver.net https://*.pstatic.net https://*.vworld.kr; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'",
};
const secure = (res) => {
  const out = new Response(res.body, res);
  for (const k in SECURITY) out.headers.set(k, SECURITY[k]);
  return out;
};

const APPS = [
  // SPIRE(/spire)와 건축, 걷다(/architect)는 2026-11-16부터 이 Worker 를 거치지 않는다:
  // 각자의 Worker(worlds-tallest, archi2)가 경로 라우트로 바로 받는다.
  // 기피시설 지도(ghmun-nimby-map)는 루트에서 도는 정적 사이트라 /nimby 를 떼고 넘긴다.
  // 2026-11-16 Vercel 정지로 Cloudflare Worker(ghmun-nimby-map)로 옮겼다. binding 이 있으면 origin 은 주소 계산용 자리표시다.
  { prefix: '/nimby', origin: 'https://ghmun-nimby-map.internal', binding: 'NIMBY', keepPrefix: false },
  // 공장용지 지도(factory-map)도 루트에서 도는 정적 사이트다.
  { prefix: '/factory', origin: 'https://factory-map.internal', binding: 'FACTORY', keepPrefix: false },
];


// 계산기 「공시가격 찾기」: 브라우저가 브이월드를 JSONP로 직접 부를 때 쓸 키를 건넨다.
// 브이월드는 Cloudflare(해외 IP)에서 서버로 부르면 막혀서(2026-12-20 실측 520) 중계하지 않는다.
// 키는 invisiblecity.co.kr 도메인에 묶인 브라우저용 키이고, 공개 저장소에 두지 않으려고 Worker 시크릿 VWORLD_KEY 에 둔다.
function vworldKey(env) {
  return new Response(JSON.stringify({ key: env.VWORLD_KEY || '' }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/vworld-key') return vworldKey(env);
    // 옛 주소 nimby.invisiblecity.co.kr → /nimby/ (경로는 그대로 붙인다)
    if (url.hostname === 'nimby.invisiblecity.co.kr') {
      return Response.redirect(`https://invisiblecity.co.kr/nimby${url.pathname}${url.search}`, 308);
    }
    // http → https, www → apex 를 한 번에 301로 맞춘다(검색엔진이 주소 하나만 보게).
    if (url.protocol === 'http:' || url.hostname === 'www.invisiblecity.co.kr') {
      return Response.redirect(`https://invisiblecity.co.kr${url.pathname}${url.search}`, 301);
    }
    // RETRACK은 서브도메인에서 돈다. 다른 사이트처럼 /retrack 으로 들어와도 찾아가게 한다.
    if (url.pathname === '/retrack' || url.pathname.startsWith('/retrack/')) {
      return Response.redirect(`https://retrack.invisiblecity.co.kr${url.pathname.slice('/retrack'.length) || '/'}${url.search}`, 301);
    }
    // 경로 라우트는 ?뒤까지 맞춰 보기 때문에 /architect?lang=en, /spire?fbclid=… 처럼 딱 그 경로에 ?가 붙은 주소는
    // 각 Worker 의 라우트에 안 걸리고 여기로 온다. 서비스 바인딩으로 그 Worker 에 그대로 넘긴다.
    if (url.pathname === '/architect') return env.ARCHI.fetch(request);
    if (url.pathname === '/spire') return env.SPIRE.fetch(request);
    const app = APPS.find((a) => url.pathname === a.prefix || url.pathname.startsWith(a.prefix + '/'));
    if (!app) return env.ASSETS.fetch(request);

    // 정적 사이트는 /nimby → /nimby/ 로 맞춰야 상대 경로(data/…)가 제대로 풀린다.
    if (!app.keepPrefix && url.pathname === app.prefix) {
      return Response.redirect(`${url.origin}${app.prefix}/${url.search}`, 301);
    }
    // 겹친 빗금(/factory//example.com/)이 아래 new URL 에서 다른 호스트로 읽히지 않게 하나로 줄인다.
    let path = (app.keepPrefix ? url.pathname : url.pathname.slice(app.prefix.length)).replace(/^\/+/, '/');
    // 정적 Worker 는 주소를 Vercel 때와 같게 두려고(.html 그대로) html_handling 을 꺼 두었다. 폴더 주소만 여기서 index.html 로 잇는다.
    if (app.binding && path.endsWith('/')) path += 'index.html';
    const upstream = new URL(path + url.search, app.origin);

    const headers = new Headers(request.headers);
    headers.set('x-forwarded-host', url.host);
    headers.set('x-forwarded-proto', 'https');
    // binding 이 있는 앱은 같은 계정의 다른 Worker 를 서비스 바인딩으로 직접 부른다(wrangler.jsonc services).
    const res = await env[app.binding].fetch(upstream, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
      redirect: 'manual',
    });

    // Vercel이 돌려주는 리다이렉트 주소를 블로그 도메인 기준으로 바꾼다.
    const location = res.headers.get('location');
    if (!location) return secure(res);
    const target = new URL(location, app.origin);
    if (target.origin !== app.origin) return secure(res);
    const out = new Response(res.body, res);
    out.headers.set('location', `${url.origin}${app.keepPrefix ? '' : app.prefix}${target.pathname}${target.search}`);
    return secure(out);
  },
};
