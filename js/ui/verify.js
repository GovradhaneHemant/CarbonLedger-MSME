import { repo, ready } from '../data/repository.js?v=20261223';
import { matchDocuments, payloadHash } from '../core/passport.js?v=20261223';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sha = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((b) => b.toString(16).padStart(2, '0')).join('');

const isValidPassport = (p) =>
  p && typeof p === 'object'
  && p.company && typeof p.company.name === 'string'
  && p.period && typeof p.period.label === 'string'
  && p.emissions && typeof p.emissions.total_tCO2e === 'number'
  && p.dataQuality && typeof p.dataQuality.score === 'number'
  && Array.isArray(p.documents)
  && typeof p.generatedAt === 'string';

let passport = null;
const show = async (p, source) => {
  if (!isValidPassport(p)) {
    $('#info').innerHTML = '<div class="alert bad">That file is not a valid passport JSON.</div>';
    $('#check').hidden = true;
    return;
  }
  passport = p; $('#manual').hidden = true; $('#check').hidden = false;
  const calc = await payloadHash(p, (b) => sha(b));
  const okInt = Boolean(p.integrity && typeof p.integrity.value === 'string' && p.integrity.value === calc);
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v).toFixed(2) : '0.00');
  $('#info').innerHTML = `<div class="row between"><div><h2 style="margin:0">${esc(p.company.name)}</h2><div class="muted">${esc(p.period.label)} · ID <span class="hash">${esc(p.id)}</span></div></div><span class="badge ${okInt ? 'ok' : 'bad'}">${okInt ? 'Passport data intact' : 'Passport data was altered'}</span></div>
  <div class="grid"><div class="kpi"><span class="label">Total</span><span class="value">${num(p.emissions.total_tCO2e)}</span><span class="unit">tCO₂e</span></div><div class="kpi"><span class="label">Scope 1</span><span class="value">${num(p.emissions.scope1_tCO2e)}</span></div><div class="kpi"><span class="label">Scope 2</span><span class="value">${num(p.emissions.scope2_tCO2e)}</span></div><div class="kpi"><span class="label">Scope 3</span><span class="value">${num(p.emissions.scope3_tCO2e)}</span></div><div class="kpi"><span class="label">Data quality</span><span class="value">${esc(p.dataQuality.score)}/100</span></div></div>
  <p class="small muted">Factor version ${esc(p.factorVersion)} · generated ${esc(p.generatedAt.slice(0, 10))} · ${p.documents.length} source documents · source: ${esc(source)}</p><div class="alert warn small">${esc(p.statement || '')}</div>`;
};

const check = async (files) => {
  if (!files.length || !passport) return;
  $('#res').innerHTML = `<div class="page-loader" style="min-height:5rem" role="status"><span class="spinner lg" aria-hidden="true"></span><span>Hashing ${files.length} file${files.length === 1 ? '' : 's'} inside your browser…</span></div>`;
  const hashes = [];
  for (const f of files) hashes.push({ name: f.name, sha256: await sha(await f.arrayBuffer()) });
  const { results, unknown } = matchDocuments(passport.documents, hashes);
  const matched = results.filter((r) => r.match).length;
  $('#res').innerHTML = `<div class="alert ${matched === results.length ? 'ok' : 'info'}"><strong>${matched} of ${results.length}</strong> passport documents matched the files you provided.</div>
  <div class="table-wrap"><table class="cards"><thead><tr><th>Document in passport</th><th>Result</th><th>Your file</th></tr></thead><tbody>${results.map((r) => `<tr><td data-label="Document">${esc(r.name)}<div class="hash muted">${esc(String(r.sha256 || '').slice(0, 20))}…</div></td><td data-label="Result"><span class="badge ${r.match ? 'ok' : 'warn'}" data-result="${r.match ? 'MATCH' : 'NOT PROVIDED'}">${r.match ? 'MATCH' : 'NOT PROVIDED'}</span></td><td data-label="Your file">${esc(r.matchedFile || '—')}</td></tr>`).join('')}${unknown.map((u) => `<tr><td data-label="Document">—</td><td data-label="Result"><span class="badge bad" data-result="NO MATCH">NO MATCH</span></td><td data-label="Your file">${esc(u.name)}<div class="small muted">This file's fingerprint is not in the passport. It may have been changed or is a different document.</div></td></tr>`).join('')}</tbody></table></div>`;
};

(async () => {
  await ready;
  const id = new URLSearchParams(location.search).get('id');
  const pub = id ? await repo.passports.getPublic(id) : null;
  if (pub) await show(pub, 'verified registry');
  else {
    $('#info').innerHTML = `<p>${id ? 'No passport with ID <span class="hash">' + esc(id) + '</span> was found.' : 'Open the verify link from the passport PDF (QR code) or load its JSON file.'}</p>`;
    $('#manual').hidden = false;
  }
  const f = $('#files'); f.onchange = () => check([...f.files]);
  const dz = $('#dz');
  ['dragenter', 'dragover'].forEach((e) => dz.addEventListener(e, (ev) => { ev.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((e) => dz.addEventListener(e, (ev) => { ev.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', (e) => check([...e.dataTransfer.files]));
  $('#pj').onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file || file.size > 5 * 1024 * 1024) throw new Error('File too large');
      await show(JSON.parse(await file.text()), 'loaded JSON file');
    } catch {
      $('#info').innerHTML = '<div class="alert bad">That file is not a valid passport JSON.</div>';
    }
  };
})();
