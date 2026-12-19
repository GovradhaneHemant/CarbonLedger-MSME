import { repo } from '../service.js';
import { esc, toast, formDialog, confirmDialog, withBtnLoad } from '../dom.js';
import { t } from '../i18n.js';

export async function render(root, { S, rerender }) {
  const c = await repo.companies.get(S.company.id); const isOwner = S.user.role === 'owner' || S.user.role === 'admin';
  root.innerHTML = `<div class="stack"><section class="card"><div class="row between"><h2>${t('team.members', 'Team members')}</h2>${isOwner ? `<button class="btn primary" id="add">${t('team.add', 'Add member')}</button>` : ''}</div>
  <div class="table-wrap"><table class="cards"><thead><tr><th>${t('auth.name', 'Name')}</th><th>${t('auth.email', 'Email')}</th><th>${t('team.role', 'Role')}</th><th></th></tr></thead><tbody>
  ${(c.members || []).map((m) => `<tr><td data-label="${t('auth.name', 'Name')}">${esc(m.name)}</td><td data-label="${t('auth.email', 'Email')}">${esc(m.email)}</td><td data-label="${t('team.role', 'Role')}"><span class="chip">${esc(t('role.' + m.role, m.role))}</span></td><td data-label="">${isOwner && m.uid !== S.user.id ? `<button class="btn small danger" data-rm="${m.uid}">${t('common.remove', 'Remove')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
  <p class="hint">${t('team.help', 'Owners can do everything. Accountants can upload, edit records and create passports but cannot change the team.')}</p></section>
  <section class="card"><h2>${t('team.invite', 'Invite code for buyers')}</h2><p class="muted">${t('team.invite.d', 'Give this code to a buyer so they can link you as a supplier. You choose which passports to share.')}</p><div id="inv"></div><button class="btn" id="gen">${t('team.gen', 'Create invite code')}</button></section></div>`;
  const drawInv = async () => { const l = (await repo.invites.listForCompany(S.company.id)).filter((i) => !i.used); root.querySelector('#inv').innerHTML = l.map((i) => `<p><code class="hash" style="font-size:var(--fs-l)">${esc(i.id)}</code></p>`).join(''); };
  drawInv();
  root.querySelector('#gen').onclick = (e) => withBtnLoad(e.currentTarget, t('common.creating', 'Creating…'), async () => { await repo.invites.create(S.company.id); await drawInv(); });
  const add = root.querySelector('#add');
  if (add) add.onclick = async () => {
    const v = await formDialog({ title: t('team.add', 'Add member'), bodyHtml: `<div class="field"><label for="e">${t('auth.email', 'Email')}</label><input id="e" name="email" type="email" required></div><div class="field"><label for="r">${t('team.role', 'Role')}</label><select id="r" name="role"><option value="accountant">${t('role.accountant', 'Accountant')}</option><option value="owner">${t('role.owner', 'MSME Owner')}</option></select></div>` });
    if (!v) return; try { await repo.companies.addMember(S.company.id, v.email, v.role); toast(t('team.added', 'Member added')); rerender(); } catch (e) { toast(e.message, 'bad'); }
  };
  root.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async () => { if (await confirmDialog({ title: t('team.rm', 'Remove member?'), body: '', danger: true })) { await repo.companies.removeMember(S.company.id, b.dataset.rm); rerender(); } }));
}
