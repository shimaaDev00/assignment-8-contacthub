const KEY = 'contactHub.contacts';
let contacts = JSON.parse(localStorage.getItem(KEY)) || [];
let query = '', editingId = null;

const $ = id => document.getElementById(id);
const modal = new bootstrap.Modal($('contactModal'));
const save = () => localStorage.setItem(KEY, JSON.stringify(contacts));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors = ['#dc3545','#0d6efd','#6f42c1','#f97316','#10b981','#0891b2','#db2777','#4f46e5'];
const colorFor = n => colors[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length];
const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const toast = (icon, title) => Swal.fire({ toast:true, position:'top-end', icon, title, showConfirmButton:false, timer:1800 });

const avatar = (c, small) => `<div class="av ${small ? 'sm' : ''}" style="background:${colorFor(c.name)}">${esc(initials(c.name))}
    ${!small && c.fav ? '<span class="badge-dot star"><i class="bi bi-star-fill"></i></span>' : ''}
    ${!small && c.emergency ? '<span class="badge-dot heart"><i class="bi bi-heart-fill"></i></span>' : ''}</div>`;

const mini = (c, red) => `<div class="mini">${avatar(c, true)}
    <div style="min-width:0"><div class="n">${esc(c.name)}</div><div class="p">${esc(c.phone)}</div></div>
    <a class="callbtn ${red ? 'red' : ''}" href="tel:${esc(c.phone)}" title="Call"><i class="bi bi-telephone-fill"></i></a></div>`;

function render() {
  const q = query.trim().toLowerCase();
  const sorted = [...contacts].sort((a, b) => a.name.localeCompare(b.name));
  const shown = sorted.filter(c => !q || c.name.toLowerCase().includes(q) ||
                                    c.phone.includes(q) || c.email.toLowerCase().includes(q));
  const favs = sorted.filter(c => c.fav), emgs = sorted.filter(c => c.emergency);

  $('sTotal').textContent = contacts.length;
  $('sFav').textContent = favs.length;
  $('sEmg').textContent = emgs.length;
  $('subtitle').textContent = `Manage and organize your ${contacts.length} contact${contacts.length === 1 ? '' : 's'}`;

  $('list').innerHTML = shown.length ? shown.map(c => `
    <div class="col-md-6"><div class="ccard">
      <div class="d-flex align-items-center gap-3">${avatar(c)}
        <div style="min-width:0"><div class="cname">${esc(c.name)}</div>
          <div class="cdet"><i class="bi bi-telephone"></i> ${esc(c.phone)}</div>
          <div class="cdet"><i class="bi bi-envelope"></i> ${esc(c.email)}</div></div></div>
      <div class="cact">
        <a class="btn text-success" href="tel:${esc(c.phone)}" title="Call"><i class="bi bi-telephone-fill"></i></a>
        <a class="btn text-primary" href="mailto:${esc(c.email)}" title="Send email"><i class="bi bi-envelope-fill"></i></a>
        <button class="btn ${c.fav ? 'on-star' : ''}" data-act="fav" data-id="${c.id}" title="Favorite"><i class="bi bi-star${c.fav ? '-fill' : ''}"></i></button>
        <button class="btn ${c.emergency ? 'on-heart' : ''}" data-act="emg" data-id="${c.id}" title="Emergency"><i class="bi bi-heart${c.emergency ? '-fill' : ''}"></i></button>
        <button class="btn" data-act="edit" data-id="${c.id}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
        <button class="btn text-danger" data-act="del" data-id="${c.id}" title="Delete"><i class="bi bi-trash-fill"></i></button>
      </div></div></div>`).join('')
    : `<div class="empty"><i class="bi bi-person-x"></i>${contacts.length ? 'No contacts match your search.' : 'No contacts yet. Click “Add Contact” to create the first one.'}</div>`;

  $('favList').innerHTML = favs.length ? favs.map(c => mini(c)).join('') : '<div class="empty py-3">No favorites yet.</div>';
  $('emgList').innerHTML = emgs.length ? emgs.map(c => mini(c, true)).join('') : '<div class="empty py-3">No emergency contacts yet.</div>';
}

// ---------- Validation ----------
const rules = {
  name:  v => v.trim().length >= 2,
  phone: v => /^\+?\d{10,15}$/.test(v.replace(/[\s-]/g, '')),
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
};
function validate() {
  let ok = true;
  for (const f of Object.keys(rules)) {
    const valid = rules[f]($(f).value);
    $(f).classList.toggle('is-invalid', !valid);
    if (!valid) ok = false;
  }
  $('phoneErr').textContent = 'Enter a valid phone number (10–15 digits).';
  const phone = $('phone').value.replace(/[\s-]/g, '');
  if (rules.phone($('phone').value) && contacts.some(c => c.id !== editingId && c.phone.replace(/[\s-]/g, '') === phone)) {
    $('phoneErr').textContent = 'This phone number already exists.';
    $('phone').classList.add('is-invalid');
    ok = false;
  }
  return ok;
}

// ---------- Modal ----------
function openModal(c) {
  editingId = c ? c.id : null;
  $('modalTitle').textContent = c ? 'Edit Contact' : 'Add Contact';
  $('saveBtn').textContent = c ? 'Update Contact' : 'Save Contact';
  $('name').value = c ? c.name : '';
  $('phone').value = c ? c.phone : '';
  $('email').value = c ? c.email : '';
  $('favCheck').checked = c ? !!c.fav : false;
  $('emgCheck').checked = c ? !!c.emergency : false;
  ['name','phone','email'].forEach(f => $(f).classList.remove('is-invalid'));
  modal.show();
}
$('contactModal').addEventListener('shown.bs.modal', () => $('name').focus());
$('addBtn').onclick = () => openModal(null);

$('form').addEventListener('submit', e => {
  e.preventDefault();
  if (!validate()) return;
  const data = { name:$('name').value.trim(), phone:$('phone').value.trim(), email:$('email').value.trim(),
                 fav:$('favCheck').checked, emergency:$('emgCheck').checked };
  if (editingId) {
    contacts = contacts.map(c => c.id === editingId ? { ...c, ...data } : c);
    toast('success', 'Contact updated');
  } else {
    contacts.push({ id: Date.now(), ...data });
    toast('success', 'Contact added');
  }
  save(); render(); modal.hide();
});

// ---------- Card actions ----------
$('list').addEventListener('click', async e => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const c = contacts.find(x => x.id === id);
  const act = btn.dataset.act;
  if (act === 'edit') return openModal(c);
  if (act === 'fav') { c.fav = !c.fav; save(); render(); return toast('success', c.fav ? 'Added to favorites' : 'Removed from favorites'); }
  if (act === 'emg') { c.emergency = !c.emergency; save(); render(); return toast('success', c.emergency ? 'Added to emergency' : 'Removed from emergency'); }
  if (act === 'del') {
    const r = await Swal.fire({
      title: 'Are you sure?', text: `Do you really want to delete ${c.name}?`,
      icon: 'warning', showCancelButton: true,
      confirmButtonColor: '#ef4444', confirmButtonText: 'Yes, delete', cancelButtonText: 'Cancel'
    });
    if (r.isConfirmed) { contacts = contacts.filter(x => x.id !== id); save(); render(); toast('success', 'Contact deleted'); }
  }
});

$('search').addEventListener('input', e => { query = e.target.value; render(); });
$('bell').onclick = () => toast('info', 'No new notifications');
$('gear').onclick = () => toast('info', 'Settings are not available yet');

render();