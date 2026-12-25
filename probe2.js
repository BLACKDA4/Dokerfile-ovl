'use strict';
// Diagnostic temporaire (build Render) : YouTube search HTML + telechargement direct googlevideo
const INV = 'https://invidious.darkness.services';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36';
const VID = '1oG3JwpGkio';

async function step(label, fn) {
  const t = Date.now();
  try {
    const r = await fn();
    console.log(`P2 ${label} OK ${Date.now() - t}ms ${r || ''}`);
    return r;
  } catch (e) {
    console.log(`P2 ${label} FAIL ${Date.now() - t}ms ${String(e?.cause?.code || e?.name || e?.message || e).slice(0, 140)}`);
    return null;
  }
}

(async () => {
  console.log('P2 START');

  // 1. Recherche YouTube via la page de resultats HTML
  let ytIds = [];
  await step('YTSEARCH', async () => {
    const res = await fetch('https://www.youtube.com/results?search_query=fally+ipupa&hl=fr&gl=FR', {
      headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8', Accept: 'text/html,application/xhtml+xml' },
      signal: AbortSignal.timeout(15000),
    });
    const html = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ids = [];
    let m;
    const re = /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"/g;
    while ((m = re.exec(html)) && ids.length < 8) if (!ids.includes(m[1])) ids.push(m[1]);
    if (!ids.length) {
      const re2 = /"videoId":"([A-Za-z0-9_-]{11})"/g;
      while ((m = re2.exec(html)) && ids.length < 8) if (!ids.includes(m[1])) ids.push(m[1]);
    }
    ytIds = ids;
    return `bytes=${html.length} ids=${ids.join(',')}`;
  });

  // 2. Metadonnees Invidious (pour un ID choisi par la recherche HTML ou VID)
  const testId = ytIds[0] || VID;
  let meta = null;
  await step('META', async () => {
    const res = await fetch(`${INV}/api/v1/videos/${testId}`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    meta = await res.json();
    const af = (meta.adaptiveFormats || []).length;
    const fs2 = (meta.formatStreams || []).length;
    if (!af + fs2) throw new Error('aucun format');
    return `id=${testId} title=${String(meta.title).slice(0, 35)} adaptive=${af} muxed=${fs2}`;
  });

  // 3. Telechargement direct googlevideo (URL du format 140)
  if (meta) {
    await step('DIRECT', async () => {
      const list = [...(meta.adaptiveFormats || []), ...(meta.formatStreams || [])];
      const f = list.find((x) => Number(x.itag) === 140) || list.find((x) => /audio\//.test(x.type || '')) || list[0];
      if (!f || !f.url) throw new Error('pas url');
      const res = await fetch(f.url, {
        headers: { 'User-Agent': UA, Range: 'bytes=0-524287' },
        signal: AbortSignal.timeout(25000),
      });
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 10000) throw new Error(`HTTP ${res.status} bytes=${buf.byteLength}`);
      return `itag=${f.itag} status=${res.status} bytes=${buf.byteLength} ct=${res.headers.get('content-type')}`;
    });
  }

  // 4. /latest_version&local=true (suivre la redirection manuellement et corriger //videoplayback?host=)
  await step('LATEST', async () => {
    let url = `${INV}/latest_version?id=${testId}&itag=140&local=true`;
    let body = null;
    for (let i = 0; i < 5; i++) {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Range: 'bytes=0-262143' },
        redirect: 'manual',
        signal: AbortSignal.timeout(20000),
      });
      if (res.status >= 300 && res.status < 400) {
        let loc = res.headers.get('location') || '';
        if (loc.startsWith('//')) {
          const host = new URL(loc.replace(/^\/+/, ''), 'https://x').searchParams.get('host');
          loc = `https://${host || 'rr2---sn-5opm-up5e.googlevideo.com'}/${loc.replace(/^\/+/, '')}`;
        }
        url = new URL(loc, url).href;
        continue;
      }
      body = await res.arrayBuffer();
      if (body.byteLength < 1000) throw new Error(`HTTP ${res.status} bytes=${body.byteLength}`);
      return `status=${res.status} bytes=${body.byteLength} ct=${res.headers.get('content-type')} finalHost=${new URL(url).host}`;
    }
    throw new Error('trop de redirections');
  });

  console.log('P2 DONE');
})();
