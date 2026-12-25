'use strict';
// Diagnostic temporaire (build Render) : quelles instances YouTube sont joignables depuis le cloud ?
const INV = [
  'https://inv.nadeko.net', 'https://invidious.nerdvpn.de', 'https://yt.chocolatemoo53.com',
  'https://invidious.tiekoetter.com', 'https://invidious.privacyredirect.com', 'https://invidious.f5.si',
  'https://invidious.jing.rocks', 'https://iv.melmac.space', 'https://invidious.einfachzocken.eu',
  'https://invidious.materialio.us', 'https://yewtu.be', 'https://invidious.privacydev.net',
  'https://invidious.poast.org', 'https://invidious.protokolla.fi', 'https://invidious.dhusch.de',
  'https://iv.datura.network', 'https://invidious.perennialte.ch', 'https://invidious.mynster.fi',
  'https://invidious.private.coffee', 'https://inv.zzls.xyz', 'https://invidious.reallyaweso.me',
  'https://invidious.drgns.space', 'https://invidious.lunar.icu', 'https://invidious.rmh.pw',
  'https://invidious.darkness.services', 'https://invidious.epicsite.xyz', 'https://invidious.us.projectsegfau.lt',
  'https://invidious.ducks.party', 'https://inv.tux.pizza', 'https://invidious.fdn.fr',
  'https://invidious.kavin.rocks', 'https://invidious.garudalinux.org', 'https://invidious.siv.net',
  'https://invidious.mastodonhub.com', 'https://iv.ggtyler.dev', 'https://invidious.ideletethis.net',
  'https://invidious.esmailelbob.xyz', 'https://invidious.luca0.net', 'https://invidious.nosebs.ru',
  'https://invidious.otomir23.me', 'https://invidious.r4fo.com', 'https://invidious.smnz.de',
  'https://invidious.softcreatr.dev', 'https://invidious.zooey.tech', 'https://iv.duti.dev',
  'https://invidious.baczek.me', 'https://invidious.flokinet.to', 'https://invidious.qwik.space',
  'https://invidious.travelcams.info', 'https://invidious.namazso.eu', 'https://invidious.lidarshield.cloud',
  'https://yt.artemislena.eu', 'https://invidious.privacydev.net', 'https://vid.puffyan.us',
];
const PIPED = [
  'https://api.piped.private.coffee', 'https://api.piped.yt', 'https://piped-api.codespace.cz',
  'https://piped-api.privacy.com.de', 'https://pipedapi-libre.kavin.rocks', 'https://pipedapi.adminforge.de',
  'https://pipedapi.darkness.services', 'https://pipedapi.drgns.space', 'https://pipedapi.ducks.party',
  'https://pipedapi.kavin.rocks', 'https://pipedapi.leptons.xyz', 'https://pipedapi.nosebs.ru',
  'https://pipedapi.orangenet.cc', 'https://pipedapi.owo.si', 'https://pipedapi.reallyaweso.me',
  'https://pipedapi.smnz.de', 'https://piped-api.lunar.icu', 'https://pipedapi.vermietung-berlin.com',
];
const COBALT = [
  'https://cobalt.canine.tools', 'https://coapi.selfstacked.com', 'https://api.co.rooot.gay', 'https://wukko.wolfdo.gg',
  'https://downloadapi.stuff.solutions', 'https://cobalt.api.timelessnesses.me', 'https://api-dl.cgm.rs',
  'https://co-api.mae.wtf', 'https://capi.oak.li', 'https://co.tskau.team', 'https://sea-downloadapi.stuff.solutions',
  'https://cobalt.wither.ing', 'https://cobalt-api.alexagirl.studio', 'https://coapi.kelig.me', 'https://ca.haloz.at',
  'https://nyc1.coapi.ggtyler.dev', 'https://cobalt-api.ayo.tf', 'https://cobalt.minaev.su', 'https://dlapi.miichelle.moe',
  'https://api.cobalt.tacohitbox.com', 'https://cobalt-api.luver.pw', 'https://capi.tieren.men', 'https://co.eepy.today',
  'https://cb.nyoom.fun', 'https://coapi.nuxsys.ovh', 'https://api.dl.ixhby.dev', 'https://dl-api.memorybouquet.com',
  'https://cobapi.fly.dev', 'https://api.sacreations.me', 'https://cobapi.imanity.de', 'https://api.cobalt.hoshinagi.top',
  'https://api.cobalt.witd.in', 'https://dl-api.polyg.online', 'https://dl.khyernet.xyz', 'https://cobalt.decrystalfan.app',
  'https://cobalt.misike.eu', 'https://dl01.yt-dl.click', 'https://sealdownloader.site', 'https://api-cobalt.isnubi.fr',
  'https://cobalt-api.hayper.xyz', 'https://c.suika.pw', 'https://cobaltapi.cyclingweb.top', 'https://co.otomir23.me',
  'https://cobalt-api.kwiatekmiki.com', 'https://cobalt-backend.canine.tools', 'https://api.cobalt.best',
];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36';
const VID = '1oG3JwpGkio';

async function timed(fn, ms = 9000) {
  const t = Date.now();
  try {
    const r = await fn(AbortSignal.timeout(ms));
    return { ok: true, ...r, ms: Date.now() - t };
  } catch (e) {
    return { ok: false, err: String(e?.cause?.code || e?.name || e?.message || e).slice(0, 60), ms: Date.now() - t };
  }
}

async function probeInv(base) {
  const r = await timed(async (signal) => {
    const res = await fetch(`${base}/api/v1/videos/${VID}`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal });
    if (!res.ok) return { status: res.status, body: (await res.text()).slice(0, 60).replace(/\s+/g, ' ') };
    const d = await res.json();
    return { status: res.status, formats: (d.adaptiveFormats || []).length, muxed: (d.formatStreams || []).length, title: d.title };
  });
  if (!r.ok) return `INV FAIL ${base} ${r.err} (${r.ms}ms)`;
  if (r.status !== 200) return `INV HTTP${r.status} ${base} ${r.body} (${r.ms}ms)`;
  if (!(r.formats + r.muxed > 0)) return `INV EMPTY ${base} formats=${r.formats} muxed=${r.muxed} (${r.ms}ms)`;
  let extra = '';
  const s = await timed(async (signal) => {
    const res = await fetch(`${base}/latest_version?id=${VID}&itag=140&local=true`, {
      headers: { 'User-Agent': UA, Range: 'bytes=0-262143' }, signal, redirect: 'follow',
    });
    const buf = await res.arrayBuffer();
    return { status: res.status, bytes: buf.byteLength, ct: res.headers.get('content-type') };
  }, 20000);
  if (s.ok) extra = ` | dl status=${s.status} bytes=${s.bytes} ct=${s.ct} ${s.ms}ms (${Math.round(s.bytes / Math.max(s.ms, 1))} KB/s)`;
  else extra = ` | dl FAIL ${s.err} (${s.ms}ms)`;
  return `INV OK ${base} formats=${r.formats} muxed=${r.muxed} title=${String(r.title).slice(0, 40)} (${r.ms}ms)${extra}`;
}

async function probePiped(base) {
  const r = await timed(async (signal) => {
    const res = await fetch(`${base}/streams/${VID}`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal });
    if (!res.ok) return { status: res.status, body: (await res.text()).slice(0, 60).replace(/\s+/g, ' ') };
    const d = await res.json();
    return { status: res.status, audio: (d.audioStreams || []).length, video: (d.videoStreams || []).length, title: d.title };
  });
  if (!r.ok) return `PIPED FAIL ${base} ${r.err} (${r.ms}ms)`;
  if (r.status !== 200) return `PIPED HTTP${r.status} ${base} ${r.body} (${r.ms}ms)`;
  if (!(r.audio + r.video > 0)) return `PIPED EMPTY ${base} audio=${r.audio} video=${r.video} (${r.ms}ms)`;
  return `PIPED OK ${base} audio=${r.audio} video=${r.video} title=${String(r.title).slice(0, 40)} (${r.ms}ms)`;
}

async function probeCobalt(base) {
  const r = await timed(async (signal) => {
    const res = await fetch(`${base}/`, {
      method: 'POST', signal,
      headers: { 'User-Agent': UA, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: `https://www.youtube.com/watch?v=${VID}`, downloadMode: 'audio', audioFormat: 'mp3', filenameStyle: 'basic' }),
    });
    const text = await res.text();
    let d = {};
    try { d = JSON.parse(text); } catch {}
    return { status: res.status, st: d.status, url: d.url ? 'yes' : '', err: d?.error?.code || d?.error?.message || text.slice(0, 60).replace(/\s+/g, ' ') };
  }, 12000);
  if (!r.ok) return `COBALT FAIL ${base} ${r.err} (${r.ms}ms)`;
  if (r.status < 400 && r.url) return `COBALT OK ${base} status=${r.st} (${r.ms}ms)`;
  return `COBALT HTTP${r.status} ${base} status=${r.st || ''} ${String(r.err || '').slice(0, 60)} (${r.ms}ms)`;
}

async function runAll(label, list, fn, onlyOk) {
  let i = 0;
  const results = [];
  async function worker() {
    while (i < list.length) {
      const base = list[i++];
      const line = await fn(base);
      results.push(line);
      const ok = / OK /.test(line);
      if (!onlyOk || ok) console.log(`PROBE ${label}${ok ? ' [OK]' : ''} ${line}`);
    }
  }
  await Promise.all(Array.from({ length: 16 }, worker));
  const okCount = results.filter((l) => / OK /.test(l)).length;
  console.log(`PROBE ${label} SUMMARY ok=${okCount}/${list.length}`);
}

(async () => {
  console.log('PROBE START Render build network test');
  await Promise.all([
    runAll('INVIDIOUS', INV, probeInv, true),
    runAll('PIPED', PIPED, probePiped, true),
    runAll('COBALT', COBALT, probeCobalt, false),
  ]);
  console.log('PROBE DONE');
})();
