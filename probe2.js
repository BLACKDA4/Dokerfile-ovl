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
    console.log(`P2 ${label} FAIL ${Date.now() - t}ms name=${e?.name} code=${e?.cause?.code || ''} msg=${String(e?.message || e).slice(0, 160)}`);
    return null;
  }
}

async function fetchMeta(id) {
  let last = null;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(`${INV}/api/v1/videos/${id}`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(20000),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 80)}`);
      const data = JSON.parse(text);
      if (!data || data.error) throw new Error(`api error ${JSON.stringify(data?.error || '').slice(0, 80)}`);
      return data;
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw last;
}

function gvInfo(url) {
  try {
    const u = new URL(url);
    return `host=${u.host} ip=${u.searchParams.get('ip') || ''} len=${url.length}`;
  } catch { return ''; }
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
    ytIds = ids;
    return `bytes=${html.length} ids=${ids.join(',')}`;
  });

  // 2. Metadonnees Invidious (ID fixe connu pour marcher depuis Render)
  let meta = null;
  await step('META', async () => {
    meta = await fetchMeta(VID);
    const af = (meta.adaptiveFormats || []).length;
    const fs2 = (meta.formatStreams || []).length;
    if (!af + fs2) throw new Error('aucun format');
    return `id=${VID} title=${String(meta.title).slice(0, 35)} adaptive=${af} muxed=${fs2}`;
  });

  // 3. Telechargement direct googlevideo (URL du format 140)
  if (meta) {
    await step('DIRECT', async () => {
      const list = [...(meta.adaptiveFormats || []), ...(meta.formatStreams || [])];
      const f = list.find((x) => Number(x.itag) === 140) || list.find((x) => /audio\//.test(x.type || '')) || list[0];
      if (!f || !f.url) throw new Error('pas url');
      const info = gvInfo(f.url);
      const res = await fetch(f.url, {
        headers: { 'User-Agent': UA, Range: 'bytes=0-524287' },
        signal: AbortSignal.timeout(30000),
      });
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 10000) throw new Error(`HTTP ${res.status} bytes=${buf.byteLength} ${info}`);
      return `itag=${f.itag} status=${res.status} bytes=${buf.byteLength} ct=${res.headers.get('content-type')} ${info}`;
    });
  }

  // 4. /latest_version&local=true avec correction de la redirection //videoplayback?host=
  await step('LATEST', async () => {
    let url = `${INV}/latest_version?id=${VID}&itag=140&local=true`;
    for (let i = 0; i < 6; i++) {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Range: 'bytes=0-262143' },
        redirect: 'manual',
        signal: AbortSignal.timeout(20000),
      });
      if (res.status >= 300 && res.status < 400) {
        let loc = res.headers.get('location') || '';
        if (loc.startsWith('//')) {
          const qs = loc.replace(/^\/+/, '').split('?')[1] || '';
          const host = new URLSearchParams(qs).get('host') || '';
          if (!host) throw new Error('companion location sans host');
          loc = `https://${host}/${loc.replace(/^\/+/, '')}`;
        }
        url = new URL(loc, url).href;
        continue;
      }
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 1000) throw new Error(`HTTP ${res.status} bytes=${buf.byteLength}`);
      return `status=${res.status} bytes=${buf.byteLength} ct=${res.headers.get('content-type')} finalHost=${new URL(url).host}`;
    }
    throw new Error('trop de redirections');
  });

  // 5. Recherche API Invidious (savoir si elle repond depuis Render)
  await step('INVSEARCH', async () => {
    const res = await fetch(`${INV}/api/v1/search?q=fally+ipupa&type=video`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 60)}`);
    const d = JSON.parse(text);
    return `results=${Array.isArray(d) ? d.length : 'non-array'} first=${d?.[0]?.videoId || ''}`;
  });

  console.log('P2 DONE');
})();
