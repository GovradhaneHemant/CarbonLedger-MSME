import { repo } from '../service.js';
import { esc, toast, confirmDialog, withBtnLoad } from '../dom.js';
import { t } from '../i18n.js';
import { STATES, DISCOMS, SECTORS, GSTIN_RE } from '../auth.js';
import { loadAssumptions, saveAssumptions } from '../../data/repository.js';

export async function render(root, { S, rerender }) {
  const c = S.company, A = await loadAssumptions();
  const sel = (id, opts, cur) => `<select id="${id}">${opts.map((o) => `<option ${o === cur ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  root.innerHTML = `<form id="f" class="stack" novalidate><section class="card"><h2>${t('set.company', 'Company details')}</h2><div class="form-grid">
    <div class="field"><label for="name">${t('ob.company', 'Company name')}</label><input id="name" value="${esc(c.name)}"></div>
    <div class="field"><label for="gstin">GSTIN</label><input id="gstin" value="${esc(c.gstin || '')}" maxlength="15"><span class="err" id="gerr"></span></div>
    <div class="field"><label for="state">${t('ob.state', 'State')}</label>${sel('state', STATES, c.state)}</div>
    <div class="field"><label for="discom">DISCOM</label>${sel('discom', DISCOMS, c.discom)}</div>
    <div class="field"><label for="sector">${t('ob.sector', 'Industry sector')}</label><select id="sector">${Object.entries(SECTORS).map(([k, n]) => `<option value="${k}" ${k === c.sector ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="field"><label for="cluster">${t('ob.cluster', 'Industrial cluster')}</label><input id="cluster" value="${esc(c.cluster || '')}"></div>
    <div class="field"><label for="revenue">${t('ob.revenue', 'Annual revenue (₹)')}</label><input id="revenue" type="number" min="0" value="${c.revenue || 0}"></div>
    <div class="field"><label for="output">${t('ob.output', 'Annual production output')}</label><input id="output" type="number" min="0" value="${c.output || 0}"></div>
    <div class="field"><label for="ounit">${t('ob.unit', 'Output unit')}</label><input id="ounit" value="${esc(c.outputUnit || '')}"></div></div>
    <div class="btn-row" style="margin-top:1rem"><button class="btn primary">${t('common.save', 'Save')}</button></div></section>
  <section class="card"><h2>${t('set.assume', 'Planning assumptions')}</h2><p class="muted small">${t('set.assume.d', 'Used by the savings simulator. Edit to match your quotes.')}</p><div class="form-grid">
    <div class="field"><label for="dr">${t('sim.discount', 'Discount rate (%)')}</label><input id="dr" type="number" step="0.5" value="${A.global.discountRate * 100}"></div>
    <div class="field"><label for="te">${t('set.esc', 'Tariff escalation (%/yr)')}</label><input id="te" type="number" step="0.5" value="${A.global.tariffEscalation * 100}"></div>
    <div class="field"><label for="oh">${t('set.hours', 'Operating hours / year')}</label><input id="oh" type="number" value="${A.global.operatingHours}"></div></div></section></form>
  ${repo.kind === 'local' ? `<section class="card" style="margin-top:1rem"><h2>${t('set.data', 'Data')}</h2><p class="muted small">${t('set.data.d', 'Sample data is marked and can be removed in one click.')}</p><div class="btn-row"><button class="btn danger" id="rmsample">${t('set.rmsample', 'Remove sample data')}</button></div></section>` : `<section class="card" style="margin-top:1rem"><h2>${t('set.data', 'Data')}</h2><p class="muted small">${t('set.migrate.d', 'If you previously entered records in this browser before connecting your cloud account, you can import them once below.')}</p><div class="btn-row"><button class="btn" id="migrate">${t('set.migrate', 'Import local data to cloud')}</button></div></section>`}`;
  root.querySelector('#f').addEventListener('submit', async (e) => {
    e.preventDefault(); const v = (id) => root.querySelector('#' + id).value;
    if (v('gstin') && !GSTIN_RE.test(v('gstin').toUpperCase())) { root.querySelector('#gerr').textContent = t('ob.badgstin', 'GSTIN format looks wrong (15 characters).'); return; }
    const btn = e.submitter || root.querySelector('button.primary');
    await withBtnLoad(btn, t('common.saving', 'Saving…'), async () => {
      Object.assign(c, { name: v('name'), gstin: v('gstin').toUpperCase(), state: v('state'), discom: v('discom'), sector: v('sector'), cluster: v('cluster'), revenue: +v('revenue'), output: +v('output'), outputUnit: v('ounit') });
      await repo.companies.save(c); A.global.discountRate = +v('dr') / 100; A.global.tariffEscalation = +v('te') / 100; A.global.operatingHours = +v('oh'); saveAssumptions(A);
      toast(t('common.saved', 'Saved')); rerender();
    });
  });
  const rm = root.querySelector('#rmsample');
  if (rm) rm.onclick = async () => { if (await confirmDialog({ title: t('set.rmsample', 'Remove sample data'), body: t('set.rmsample.q', 'This deletes all records and documents marked as sample. Your own data is kept.'), danger: true })) { await repo.records.removeSample(c.id); toast(t('common.done', 'Done')); } };
  const mig = root.querySelector('#migrate');
  if (mig) mig.onclick = () => withBtnLoad(mig, t('common.importing', 'Importing…'), async () => {
    try {
      const { migrateLocalToRemote } = await import('../../data/migrate.js');
      const r = await migrateLocalToRemote(repo, c.id);
      toast(`Imported ${r.documents} docs, ${r.records} records, ${r.upgrades} upgrades, ${r.passports} passports`);
    } catch (e) { toast(e.message, 'bad'); }
  });
}
