'use strict';
/* Dokter Hub: Jadwal Jaga. Semua data disimpan di HP pengguna; jadwal dibagikan lewat link. */
(() => {
const KUNCI = 'dokterhub-data-1', MAX = 7,
HR = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
HP = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'],
BU = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
WR = ['#d8e8ff', '#e9ddff', '#d4f2df', '#fff0bd', '#ffdce5', '#ccf0f6', '#ffe1cb', '#e6ebd4', '#f6ddf4', '#dce4f7', '#fde5d6', '#d5f0ea'],
OP = ['IGD', 'Rawat Inap', 'ICU', 'Kamar Operasi', 'Ruang Bersalin', 'Anestesi', 'Poliklinik', 'Lab', 'Radiologi'],
POLA = {
  hari: { nama: '1 hari penuh', slot: [0], label: ['24 jam'], jam: ['24 jam'] },
  '2shift': { nama: '2 shift', slot: [0, 1], label: ['Pagi', 'Malam'], jam: ['07.00–19.00', '19.00–07.00'] }
},
// SKB 3 Menteri No. 1205/3/2 Tahun 2026 (libur nasional dan cuti bersama 2027)
LIBUR = {
  '2027-1-1': 'Tahun Baru', '2027-1-5': 'Isra Mikraj', '2027-2-5': 'Cuti Bersama Imlek', '2027-2-6': 'Imlek',
  '2027-3-8': 'Nyepi', '2027-3-9': 'Cuti Bersama Idulfitri', '2027-3-10': 'Idulfitri', '2027-3-11': 'Idulfitri',
  '2027-3-12': 'Cuti Bersama Idulfitri', '2027-3-15': 'Cuti Bersama Idulfitri', '2027-3-25': 'Cuti Bersama Wafat Yesus Kristus',
  '2027-3-26': 'Wafat Yesus Kristus', '2027-3-28': 'Paskah', '2027-5-1': 'Hari Buruh', '2027-5-6': 'Kenaikan Yesus Kristus',
  '2027-5-17': 'Iduladha', '2027-5-18': 'Cuti Bersama Iduladha', '2027-5-19': 'Cuti Bersama Waisak', '2027-5-20': 'Waisak',
  '2027-6-1': 'Hari Lahir Pancasila', '2027-6-6': 'Tahun Baru Islam', '2027-8-15': 'Maulid Nabi', '2027-8-17': 'Kemerdekaan RI',
  '2027-12-24': 'Cuti Bersama Natal', '2027-12-25': 'Natal', '2027-12-26': 'Isra Mikraj'
},
TETAP = { '1-1': 'Tahun Baru', '5-1': 'Hari Buruh', '6-1': 'Hari Lahir Pancasila', '8-17': 'Kemerdekaan RI', '12-25': 'Natal' };

const $ = i => document.getElementById(i),
esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'),
bulanIni = () => { const n = new Date(); return n.getFullYear() * 12 + n.getMonth(); },
nd = m => new Date(Math.floor(m / 12), m % 12 + 1, 0).getDate(),
acak = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), x => (x % 36).toString(36)).join('');

/* ---------- Data ---------- */
let D = {}, aktif = '', ym = bulanIni(), tab = 'home', fil = 0, undo = [], rusak = false, slot = null, slotAwal = '', tm, pasang = null, animTab = false, animCal = false;
const dok = () => D[aktif],
edit = () => !!dok()?.milik,
milikku = () => Object.values(D).find(d => d.milik);

const teks = (s, n) => typeof s == 'string' ? s.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '';
// Semua data dari luar (link, cadangan, penyimpanan) wajib lewat sini
const bersih = x => {
  if (!x || typeof x != 'object' || !Array.isArray(x.P)) return null;
  const P = [], ada = new Set();
  for (const p of x.P.slice(0, MAX)) {
    const id = Number(p?.id), n = teks(p?.n, 34);
    if (!Number.isInteger(id) || id < 1 || id > 1e6 || ada.has(id) || !n) continue;
    ada.add(id);
    P.push({ id, n, gd: teks(p.gd, 14), gb: teks(p.gb, 40), c: Math.abs(Number(p.c) | 0) % WR.length });
  }
  if (!P.length) return null;
  const S = {};
  for (const k of Object.keys(x.S || {}).slice(0, 60)) {
    const m = Number(k), a = x.S[k];
    if (!Number.isInteger(m) || m < 24000 || m > 26400 || !Array.isArray(a)) continue;
    S[m] = Array.from({ length: nd(m) * 3 }, (_, t) => Array.isArray(a[t]) ? [...new Set(a[t])].filter(i => ada.has(i)) : []);
  }
  return {
    sid: /^[a-z0-9]{6,12}$/.test(x.sid) ? x.sid : acak(), w: Math.min(Math.max(Number(x.w) || 0, 0), Math.floor(Date.now() / 1000)),
    rs: teks(x.rs, 34), dep: teks(x.dep, 28), pola: Object.hasOwn(POLA, x.pola) ? x.pola : 'hari',
    adm: ada.has(x.adm) ? x.adm : P[0].id, id: Math.max(Number(x.id) | 0, ...ada), me: ada.has(x.me) ? x.me : 0,
    milik: x.milik === true, contoh: x.contoh === true, bagi: typeof x.bagi == 'string' ? x.bagi.slice(0, 9000) : '', bagiW: Number(x.bagiW) || 0, P, S
  };
};
const muat = () => {
  try {
    const x = JSON.parse(localStorage.getItem(KUNCI));
    D = {};
    for (const d of Object.values(x?.D || {})) { const b = bersih(d); if (b) D[b.sid] = b; }
    aktif = D[x?.aktif] ? x.aktif : Object.keys(D)[0] || '';
  } catch { D = {}; aktif = ''; }
};
const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify({ aktif, D })); rusak = false; } catch { rusak = true; } };
const catat = () => { undo.push(JSON.stringify(dok())); if (undo.length > 30) undo.shift(); };

/* ---------- Jadwal ---------- */
const Y = () => Math.floor(ym / 12), M = () => ym % 12,
tgl = t => Math.floor(t / 3) + 1,
wd = (d, m = ym) => (new Date(Math.floor(m / 12), m % 12, d).getDay() + 6) % 7,
lib = d => LIBUR[`${Y()}-${M() + 1}-${d}`] || TETAP[`${M() + 1}-${d}`],
merah = d => wd(d) == 6 || !!lib(d),
pl = () => POLA[dok().pola],
harian = () => dok().pola == 'hari',
lihat = (m = ym) => dok().S[m] || Array.from({ length: nd(m) * 3 }, () => []),
ubahSlot = t => (dok().S[ym] ??= Array.from({ length: nd(ym) * 3 }, () => []))[t],
P = i => dok().P.find(p => p.id == i),
warna = i => WR[P(i)?.c ?? 0],
polos = n => n.replace(/^((prof|drg?|ns)\.\s*|(drg?|ns)\s+)+/i, ''),
gelar = p => [p.gd, polos(p.n)].filter(Boolean).join(' '),
lengkap = p => gelar(p) + (p.gb ? ', ' + p.gb : ''),
ini = p => polos(p.n).split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase(),
chip = i => `<span class="k" style="--c:${warna(i)}">${esc(ini(P(i)))}</span>`,
pendek = n => { const w = polos(n).split(/\s+/)[0]; return w.length > 7 ? w.slice(0, 6) + '.' : w; },
semuaSlot = (m = ym) => Array.from({ length: nd(m) * 3 }, (_, t) => t).filter(t => pl().slot.includes(t % 3)),
jaga = (i, m = ym) => { const s = lihat(m); return semuaSlot(m).filter(t => s[t].includes(i)); },
kosong = () => { const s = lihat(); return semuaSlot().filter(t => !s[t].length); },
kata = () => harian() ? 'tanggal' : 'shift',
judulSlot = (t, m = ym) => `${HP[wd(tgl(t), m)]}, ${tgl(t)} ${BU[m % 12]}${harian() ? '' : ' (' + pl().label[t % 3] + ')'}`;

// Slot persis sebelum / sesudah, juga menyeberang bulan
const tetangga = (t, arah) => {
  const s = pl().slot; let i = s.indexOf(t % 3) + arah, d = tgl(t), m = ym;
  if (i < 0) { i = s.length - 1; d--; } else if (i >= s.length) { i = 0; d++; }
  if (d < 1) { m--; d = nd(m); } else if (d > nd(m)) { m++; d = 1; }
  return lihat(m)[(d - 1) * 3 + s[i]] || [];
};
const mepet = (t, i) => tetangga(t, -1).includes(i) || tetangga(t, 1).includes(i);
const isiOtomatis = () => {
  let n = 0; const jml = Object.fromEntries(dok().P.map(p => [p.id, jaga(p.id).length]));
  for (const t of kosong()) {
    const c = dok().P.filter(p => !mepet(t, p.id)).sort((a, b) => jml[a.id] - jml[b.id])[0];
    if (c) { ubahSlot(t).push(c.id); jml[c.id]++; n++; }
  }
  return n;
};
const sekarang = () => {
  const n = new Date(), h = n.getHours(); let j = 0;
  if (!harian()) { j = h >= 7 && h < 19 ? 0 : 1; if (h < 7) n.setDate(n.getDate() - 1); }
  return { m: n.getFullYear() * 12 + n.getMonth(), t: (n.getDate() - 1) * 3 + j };
};
const berikut = i => {
  const k = sekarang();
  for (const m of Object.keys(dok().S).map(Number).filter(m => m >= k.m).sort((a, b) => a - b)) {
    const t = jaga(i, m).find(t => m > k.m || t >= k.t);
    if (t !== undefined) return { m, t };
  }
};

/* ---------- Link jadwal ---------- */
const b64 = s => btoa(Array.from(new TextEncoder().encode(s), x => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt()));
const isiLink = () => {
  const d = dok(), ix = new Map(d.P.map((p, i) => [p.id, i])), S = {};
  for (const m of Object.keys(d.S).map(Number).filter(m => m >= bulanIni() - 1).sort((a, b) => a - b).slice(0, 6)) {
    if (d.S[m].some(a => a.length)) S[m] = semuaSlot(m).map(t => d.S[m][t].map(i => ix.get(i)).join('')).join(',');
  }
  return [d.rs, d.dep, d.pola, ix.get(d.adm), d.contoh ? 1 : 0, d.P.map(p => [p.id, p.gd, p.n, p.gb, p.c]), S];
};
const alamat = () => location.origin + location.pathname.replace(/index\.html$/, '');
const buatLink = i => { const d = dok(), w = d.milik ? Math.floor(Date.now() / 1000) : d.w; return `${alamat()}#j=${b64(JSON.stringify([1, d.sid, w, ...isiLink()]))}${i ? '&k=' + i : ''}`; };
const bacaLink = s => {
  const q = /#j=([\w-]{20,20000})(?:&k=(\d{1,7}))?/.exec(s); if (!q) return null;
  try {
    const [v, sid, w, rs, dep, pola, adm, contoh, O, B] = JSON.parse(unb64(q[1]));
    if (v !== 1 || !/^[a-z0-9]{6,12}$/.test(sid) || !Object.hasOwn(POLA, pola) || !Array.isArray(O)) return null;
    const PP = O.slice(0, MAX).map(([id, gd, n, gb, c]) => ({ id, gd, n, gb, c })), S = {}, sl = POLA[pola].slot;
    for (const m of Object.keys(B || {}).slice(0, 6)) {
      const a = []; String(B[m]).split(',').slice(0, 93).forEach((x, i) => { a[Math.floor(i / sl.length) * 3 + sl[i % sl.length]] = [...x].map(z => PP[z]?.id).filter(Boolean); });
      S[m] = a;
    }
    return bersih({ sid, w, rs, dep, pola, adm: PP[adm]?.id, contoh: contoh === 1, P: PP, S, me: Number(q[2]) || 0 });
  } catch { return null; }
};
const waktu = w => { const n = new Date(w * 1000); return `${n.getDate()} ${BU[n.getMonth()]} ${n.getFullYear()} pukul ${String(n.getHours()).padStart(2, '0')}.${String(n.getMinutes()).padStart(2, '0')}`; };
const terima = s => {
  const d = bacaLink(s);
  if (!d) { say('Link jadwal tidak terbaca. Minta admin mengirim ulang.'); return false; }
  const lama = D[d.sid]; undo = []; fil = 0; tab = 'home'; ym = bulanIni(); aktif = d.sid;
  if (lama?.milik) say('Ini jadwal milikmu sendiri');
  else if (lama && lama.w > d.w) say('Link ini lebih lama. Jadwal terbaru tetap dipakai.');
  else { if (!d.me && lama) d.me = d.P.some(p => p.id == lama.me) ? lama.me : 0; D[d.sid] = d; say('Jadwal dibuka'); }
  simpan(); return true;
};
const tandaBagi = () => { const d = dok(); if (!d.milik) return; d.bagi = JSON.stringify(isiLink()); d.bagiW = Math.floor(Date.now() / 1000); simpan(); };
const belumBagi = () => edit() && !dok().contoh && dok().bagi != JSON.stringify(isiLink());

/* ---------- Tampilan ---------- */
const say = s => { $('toast').textContent = s; clearTimeout(tm); tm = setTimeout(() => $('toast').textContent = '', 3400); };
const svg = (p, a = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${a}>${p}</svg>`;
const IC = {
  home: '<path d="M4 20V10l8-6 8 6v10zM10 20v-6h4v6"/>', dokter: '<circle cx="9" cy="8" r="4"/><path d="M2 20c0-8 14-8 14 0M16 5a4 4 0 0 1 0 7M18 14c3 1 4 3 4 6"/>',
  dep: '<path d="M4 20V5h10v15M14 10h6v10M2 20h20M9 8v4M7 10h4"/>', akun: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4.2 3.6-7 8-7s8 2.8 8 7"/>',
  cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/>', clk: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>', spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
  wa: '<path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.5L3 20.5l1.3-4.7A8.5 8.5 0 1 1 20.5 11.8z"/>', kunci: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
};
const LOGO = '<svg viewBox="0 0 60 60" aria-hidden="true"><use href="#dhL"/><use href="#dhL" transform="translate(60,0) scale(-1,1)"/><use href="#dhL" transform="translate(0,60) scale(1,-1)"/><use href="#dhL" transform="translate(60,60) scale(-1,-1)"/></svg>';

const kotak = (d, kini, belum) => {
  const s = lihat(), ts = pl().slot.map(j => (d - 1) * 3 + j), a = s[ts[0]], adaKosong = !belum && ts.some(t => !s[t].length), me = dok().me, pudar = i => fil && fil != i,
  nama = ts.map((t, j) => (harian() ? '' : pl().label[j] + ' ') + (s[t].map(i => esc(gelar(P(i)))).join(', ') || (belum ? 'belum dibagikan' : 'kosong'))).join('; '),
  kls = `d ${merah(d) ? 'r' : ''} ${d == kini ? 'td' : ''} ${adaKosong ? 'empty-cell' : ''}`,
  hd = `data-a="hari" data-v="${d}" aria-label="${HP[wd(d)]} ${d}${lib(d) ? ', ' + esc(lib(d)) : ''}: ${nama}"`,
  no = `<b>${d}</b>${lib(d) ? `<span class="hol-dot"></span><span class="hol">${esc(lib(d))}</span>` : ''}`,
  nm = (i, f) => `<span class="nm ${f ? 'f' : ''}" style="--c:${warna(i)}"><s>${a.length == 1 && P(i).gd ? esc(P(i).gd.split(' ').at(-1)) + '<br>' : ''}${esc(pendek(P(i).n))}</s><u>${esc(gelar(P(i)))}</u></span>`;
  if (!harian()) return `<button class="${kls}" ${hd}>${no}${ts.map(t => {
    const l = [...s[t]].sort((x, y) => (y == fil) - (x == fil) || (y == me) - (x == me)), n = l.length > 2 ? 1 : 2;
    return `<span class="sh">${!l.length ? belum ? '' : `<i class="e ${fil ? 'f' : ''}">?</i>` : l.slice(0, n).map(i => `<i style="--c:${warna(i)}" class="${pudar(i) ? 'f' : ''} ${i == me ? 'm' : ''}">${esc(ini(P(i)))}</i>`).join('') + (l.length > 2 ? `<i style="--c:#e4e2f2">+${l.length - 1}</i>` : '')}</span>`;
  }).join('')}</button>`;
  if (!a.length) return `<button class="${kls}" ${hd}>${no}${belum ? '' : '<span class="nm e"><s>?</s><u>Kosong</u></span>'}</button>`;
  if (a.length == 1) return `<button class="${kls} c ${pudar(a[0]) ? 'f' : ''} ${a[0] == me ? 'm' : ''}" style="--c:${warna(a[0])}" ${hd}>${no}${nm(a[0])}</button>`;
  return `<button class="${kls} ${a.includes(me) ? 'm' : ''}" ${hd}>${no}${a.slice(0, a.length > 3 ? 2 : 3).map(i => nm(i, pudar(i))).join('')}${a.length > 3 ? `<span class="xs">+${a.length - 2}</span>` : ''}</button>`;
};

const V = {
  home() {
    const d = dok(), k = sekarang(), on = (d.S[k.m]?.[k.t] || []), nx = d.me ? berikut(d.me) : null, kos = kosong().length, belum = !edit() && !d.S[ym],
    kini = ym == bulanIni() ? new Date().getDate() : 0, hl = Array.from({ length: nd(ym) }, (_, x) => x + 1).filter(lib);
    return `<div class="hero-grid">
      ${d.S[k.m] ? `<div class="hero-card"><div class="hc-icon">${svg(IC.cal)}</div><div><div class="hc-label">${harian() ? 'Jaga hari ini' : 'Sedang jaga sekarang'}</div><div class="hc-val">${on.map(i => `<span class="hc-pill" style="--c:${warna(i)}">${esc(gelar(P(i)))}</span>`).join('') || '<span class="no">Belum ada petugas</span>'}</div></div></div>` : ''}
      ${nx ? `<div class="hero-card"><div class="hc-icon">${svg(IC.clk)}</div><div><div class="hc-label">Jaga kamu berikutnya</div><div class="hc-val">${esc(judulSlot(nx.t, nx.m))}</div></div></div>` : ''}
    </div>
    <section class="pn">
      <div class="mo"><button class="nav-mo" data-a="ym" data-v="-1" aria-label="Bulan sebelumnya">‹</button>
        <div class="mo-title"><h2>${BU[M()]} ${Y()}</h2>${ym != bulanIni() ? '<button class="jump-today" data-a="ym0">Bulan ini</button>' : ''}</div>
        <button class="nav-mo" data-a="ym" data-v="1" aria-label="Bulan berikutnya">›</button></div>
      <div class="cal ${animCal ? 'anim-in' : ''}">${HR.map(x => `<div class="wd">${x}</div>`).join('')}${'<span></span>'.repeat(wd(1))}${Array.from({ length: nd(ym) }, (_, x) => kotak(x + 1, kini, belum)).join('')}</div>
      ${hl.length ? `<div class="hol-list">${hl.map(x => `<span class="hol-chip">${x} ${BU[M()]}: ${esc(lib(x))}</span>`).join('')}</div>` : ''}
      ${harian() ? '' : '<p class="xs" style="margin-top:10px">Baris atas <b>Pagi</b> (07.00–19.00), baris bawah <b>Malam</b> (19.00–07.00).</p>'}
      ${belum ? '<div class="empty-alert">Jadwal bulan ini belum dibagikan admin</div>' : kos ? `<div class="empty-alert">${kos} ${kata()} masih kosong</div>` : `<div class="ok-alert">✓ Semua ${kata()} bulan ini sudah terisi</div>`}
      <div class="toolbar">${edit() ? `<button data-a="auto" ${kos ? '' : 'disabled'}>${svg(IC.spark)}Isi otomatis</button><button class="q" data-a="undo" ${undo.length ? '' : 'disabled'}>${svg(IC.undo)}Urungkan</button>` : ''}
        <button class="q" data-a="cetak" ${belum ? 'disabled' : ''}>${svg(IC.print)}Cetak / PDF</button>${edit() ? `<button class="hijau" data-a="undang">${svg(IC.wa)}Bagikan via WA</button>` : ''}</div>
      ${edit() ? `<p class="xs" style="margin-top:10px">${d.contoh ? 'Ketuk tanggal untuk mencoba mengisi jadwal.' : belumBagi() ? '<b class="no">Ada perubahan yang belum dibagikan.</b> Dokter baru melihatnya setelah kamu kirim link terbaru.' : `Terakhir dibagikan ${waktu(d.bagiW)}. Belum ada perubahan sejak itu.`}</p>` : ''}
    </section>
    <section class="pn"><div class="sec-head"><div><h2>Tanggal jaga per dokter</h2><p class="xs">Ketuk nama untuk menyorot jadwalnya di kalender.</p></div>${fil ? `<button class="filter-clear" data-a="fil" data-v="${fil}">Tampilkan semua</button>` : ''}</div>
      ${d.P.map(p => { const m = jaga(p.id), l = m.filter(t => merah(tgl(t))).length; return `<div class="per" style="--c:${WR[p.c]}" ${fil == p.id ? 'aria-current="true"' : ''}><button data-a="fil" data-v="${p.id}" aria-pressed="${fil == p.id}"><span class="per-info">${chip(p.id)}<span class="per-name">${esc(lengkap(p))}</span></span><span class="per-count">${m.length} jaga${l ? ` · <span class="no">${l} hari libur</span>` : ''}</span></button>${m.length ? `<div class="tg">${m.map(t => `<i class="${merah(tgl(t)) ? 'r' : ''}">${HR[wd(tgl(t))]}<b>${tgl(t)}</b>${harian() ? '' : pl().label[t % 3]}</i>`).join('')}</div>` : '<p class="xs">Belum ada jadwal di bulan ini.</p>'}</div>`; }).join('')}</section>`;
  },
  dokter() {
    const d = dok(), n = d.P.length;
    return `${edit() ? `<section class="pn"><div class="row sp"><h2>Kuota gratis</h2><span class="tag">${n} dari ${MAX} dokter</span></div><p class="s" style="margin-top:4px">${n < MAX ? `Masih ada ${MAX - n} tempat.` : 'Kuota gratis sudah penuh.'}</p><div class="quo">${Array.from({ length: MAX }, (_, i) => d.P[i] ? `<i style="--c:${WR[d.P[i].c]}">${esc(ini(d.P[i]))}</i>` : '<i class="n">+</i>').join('')}</div></section>` : ''}
    <section class="pn"><div class="sec-head" style="margin-bottom:8px"><h2>Tim dokter</h2><span class="xs">${BU[M()]} ${Y()}</span></div><div>
      ${d.P.map(p => { const T = edit() ? 'button' : 'div'; return `<${T} ${edit() ? `data-a="ubah" data-v="${p.id}"` : ''} class="li">${chip(p.id)}<div><b>${esc(lengkap(p))}</b>${p.id == d.adm ? '<span class="tag">Admin</span>' : ''}<br><span class="xs">${jaga(p.id).length} jaga bulan ini</span></div>${edit() ? '<span class="chev">›</span>' : ''}</${T}>`; }).join('')}</div>
      ${edit() ? `<div class="tumpuk"><button data-a="${n < MAX ? 'tambah' : 'penuh'}">Tambah dokter</button><button class="hijau" data-a="undang">${svg(IC.wa)}Bagikan jadwal via WA</button></div>` : ''}</section>`;
  },
  dep() {
    const d = dok();
    return `<section class="pn dep"><div class="row sp"><h2>${esc(d.rs || 'RS / Klinik')}</h2><span class="tag">Gratis</span></div><div class="dep-summary"><div class="row sp"><h3>${esc(d.dep || 'Departemen')}</h3><span class="tag-green">Aktif</span></div><p class="s" style="margin-top:6px">${d.P.length} dokter · Pola ${pl().nama}</p><p class="xs" style="margin-top:4px">${harian() ? 'Dokter jaga 24 jam penuh per tanggal.' : 'Pagi 07.00–19.00 · Malam 19.00–07.00'}</p></div></section>
    ${edit() ? `<section class="pn lk"><div class="row sp" style="margin-bottom:6px"><h2>Departemen lain</h2><span class="tag-lock">Segera hadir</span></div>${[2, 3, 4, 5].map(i => `<button class="li" data-a="paket"><div><b>Slot ${i}</b><br><span class="xs">Terkunci</span></div>${svg(IC.kunci)}</button>`).join('')}</section>` : ''}`;
  },
  akun() {
    const d = dok(), e = edit(), me = P(d.me), ln = !OP.includes(d.dep), lain = Object.values(D);
    return `<section class="pn"><div class="row sp" style="flex-wrap:nowrap"><div class="row" style="flex-wrap:nowrap;gap:12px">${me ? chip(me.id) : '<span class="k" style="--c:#efeff4">?</span>'}<div><h3>${me ? esc(lengkap(me)) : 'Belum memilih nama'}</h3><p class="xs">${e ? 'Admin jadwal ini' : 'Hanya melihat'}</p></div></div><button class="q" data-a="siapa" style="flex:none">${me ? 'Ganti' : 'Pilih'}</button></div></section>
    ${e ? `<section class="pn dep"><h2>Pengaturan jadwal</h2>
      <label>Nama RS atau klinik<input id="rs" maxlength="34" value="${esc(d.rs)}" placeholder="Contoh: RS Cempaka"></label>
      <label>Departemen<select id="depS">${[...OP, 'Lainnya'].map(o => `<option ${(o == 'Lainnya' ? ln : o == d.dep) ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
      ${ln ? `<label>Nama departemen<input id="lain" maxlength="28" value="${esc(d.dep)}" placeholder="Misalnya: Hemodialisa"></label>` : ''}
      <div><span class="lbl">Shift per hari</span><div class="seg" role="group" aria-label="Shift per hari"><button data-a="pola" data-v="hari" aria-pressed="${harian()}">1</button><button data-a="pola" data-v="2shift" aria-pressed="${!harian()}">2</button><button class="lk-btn" data-a="paket" aria-label="3 shift, terkunci">3 ${svg(IC.kunci)}</button><button class="lk-btn" data-a="paket" aria-label="4 shift, terkunci">4 ${svg(IC.kunci)}</button></div></div></section>` : ''}
    <section class="pn"><h2>Jadwal di HP ini</h2><div style="margin-top:8px">${lain.map(x => `<button class="li" data-a="pilih" data-v="${x.sid}"><div><b>${esc([x.rs, x.dep].filter(Boolean).join(' - ') || 'Jadwal')}</b>${x.sid == aktif ? '<span class="tag">Dibuka</span>' : ''}<br><span class="xs">${x.milik ? 'Kamu admin' : 'Versi ' + waktu(x.w)}</span></div><span class="chev">›</span></button>`).join('')}</div>
      <div class="tumpuk"><button class="q" data-a="tempel">Buka link jadwal</button>${milikku() ? '' : '<button class="q" data-a="mulai">Buat jadwal sendiri</button>'}${e ? '' : '<button class="danger" data-a="tanyaBuang">Hapus jadwal ini dari HP</button>'}</div></section>
    ${e ? `<section class="pn"><h2>Cadangan</h2><p class="s" style="margin-top:4px">Jadwal hanya tersimpan di HP ini. Simpan cadangan rutin, terutama sebelum ganti HP atau membersihkan browser.</p><div class="tumpuk"><button data-a="cadang">Simpan cadangan</button><button class="q" data-a="pulih">Pulihkan dari cadangan</button><button class="danger" data-a="tanyaHapus">Hapus semua jadwal</button></div></section>` : ''}
    <section class="pn"><h2>Pasang di HP</h2><p class="s" style="margin-top:4px">${matchMedia('(display-mode:standalone)').matches ? 'Aplikasi sudah terpasang.' : 'iPhone: buka di Safari, ketuk Bagikan, lalu Tambah ke Layar Utama. Setelah itu, tempel link jadwal di aplikasinya. Android: buka di Chrome, lalu pilih Instal aplikasi.'}</p>${pasang ? '<div class="tumpuk"><button data-a="pasang">Instal aplikasi</button></div>' : ''}</section>
    <section class="pn"><h2>Privasi</h2><p class="s" style="margin-top:4px">Nama dan jadwal tidak dikirim ke server Dokter Hub. Isinya ikut di dalam link, jadi siapa pun yang memegang link bisa membacanya. Kirim hanya ke tim kamu.</p></section>`;
  }
};
const sambut = () => `<section class="kos"><div class="brand-ic besar">${LOGO}</div><div><h2>Jadwal jaga dokter, rapi dalam satu kalender</h2><p class="s" style="margin-top:6px">Admin menyusun jadwal, dokter melihatnya lewat link WhatsApp. Gratis, tanpa daftar akun.</p></div><div class="tumpuk" style="width:100%"><button data-a="mulai">Saya admin, buat jadwal</button><button class="q" data-a="tempel">Saya dokter, buka link jadwal</button><button class="ghost" data-a="contoh">Lihat contoh dulu</button><button class="ghost" data-a="pulih">Pulihkan dari cadangan</button></div></section>`;

const draw = () => {
  const d = dok(), f = document.activeElement?.dataset, k = f?.a ? `[data-a="${f.a}"][data-v="${f.v ?? ''}"]` : '', me = d && P(d.me);
  $('app').innerHTML = `<header class="top"><div class="in row sp"><div class="brand"><div class="brand-ic">${LOGO}</div><div><h1>Dokter Hub</h1><p class="brand-sub">${esc(d ? [d.rs, d.dep].filter(Boolean).join(' - ') || 'Jadwal Jaga' : 'Jadwal Jaga')}</p></div></div>
    ${d ? `<button class="me ${me ? '' : 'unset'}" data-a="siapa" data-v=""><span class="k" ${me ? `style="--c:${warna(me.id)}"` : ''}>${me ? esc(ini(me)) : '?'}</span><span><span class="me-name">${me ? esc(polos(me.n).split(' ')[0]) : 'Pilih'}</span><em>${me ? edit() ? 'Admin' : 'Dokter' : 'namamu'}</em></span></button>` : ''}</div></header>
  <main class="in">${rusak ? '<div class="banner err"><span>Perubahan gagal disimpan di HP ini. Penyimpanan browser penuh atau diblokir (mode privat).</span><button data-a="ulang">Coba lagi</button></div>' : ''}
    ${d?.contoh ? `<div class="banner warn"><span><b>Data contoh.</b> Nama dan jadwal ini fiktif.</span><button data-a="${milikku() === d || !milikku() ? 'mulai' : 'pilih'}" data-v="${milikku()?.sid ?? ''}">Buat jadwal asli</button></div>` : ''}
    ${d && !d.milik && !d.contoh ? `<div class="banner preview"><span>Versi ${waktu(d.w)}. Kalau jadwal berubah, buka link terbaru dari admin.</span></div>` : ''}
    <div class="${animTab ? 'anim-in' : ''}">${d ? V[tab]() : sambut()}</div></main>`;
  $('nav').hidden = !d;
  $('nv').innerHTML = [['home', 'Home'], ['dokter', 'Dokter'], ['dep', 'Departemen'], ['akun', 'Akun']].map(([v, t]) => `<button data-a="nav" data-v="${v}" aria-pressed="${tab == v}"><span class="nv-ic">${svg(IC[v])}</span>${t}</button>`).join('');
  if (k && !$('dlg').open) document.querySelector(k)?.focus({ preventScroll: true });
  animTab = animCal = false;
};

/* ---------- Dialog ---------- */
const buka = h => { const g = $('dlg'), y = g.open ? g.scrollTop : 0; g.innerHTML = '<div class="sheet-handle" aria-hidden="true"></div>' + h; g.scrollTop = y; if (!g.open) g.showModal(); },
tutup = () => { if ($('dlg').open) $('dlg').close(); },
kepala = t => `<div class="row sp" style="flex-wrap:nowrap"><h2>${t}</h2><button class="q" data-a="tutup">Tutup</button></div>`;
const tanya = (j, t, a, v, y) => buka(kepala(j) + `<p class="s" style="margin:10px 0 16px">${t}</p><button class="danger" style="width:100%" data-a="${a}" data-v="${v}">${y}</button>`);
const isiHari = d => buka(kepala(`${HP[wd(d)]}, ${d} ${BU[M()]}`) + (lib(d) ? `<span class="hol-chip" style="margin-top:8px">${esc(lib(d))}</span>` : '') + pl().slot.map((j, i) => {
  const t = (d - 1) * 3 + j, a = lihat()[t];
  return `<div class="row sp" style="margin-top:16px"><h3>${harian() ? 'Dokter jaga' : `${pl().label[i]} <span class="xs">${pl().jam[i]}</span>`}</h3>${edit() ? `<button class="q" data-a="slot" data-v="${t}">${a.length ? 'Ubah' : 'Isi'}</button>` : ''}</div>${a.map(i => `<div class="slot" style="--c:${warna(i)}">${chip(i)}<span>${esc(lengkap(P(i)))}</span></div>`).join('') || '<p class="no" style="margin-top:6px">Belum ada petugas</p>'}`;
}).join(''));
const isiSlot = () => buka(`<div class="row sp" style="flex-wrap:nowrap"><h2>${judulSlot(slot)}</h2><button data-a="beres">Selesai</button></div><p class="s" style="margin:6px 0 8px">Ketuk nama untuk memilih. Boleh lebih dari satu.</p>` + dok().P.map(p => {
  const on = lihat()[slot].includes(p.id), w = mepet(slot, p.id);
  return `<button class="li" data-a="isi" data-v="${p.id}" aria-pressed="${on}">${chip(p.id)}<div><b>${esc(lengkap(p))}</b><br><span class="${w ? 'no' : 'xs'}">${w ? 'Jaga berurutan, tanpa jeda istirahat' : jaga(p.id).length + ' jaga bulan ini'}</span></div><span class="ck">${on ? '✓' : ''}</span></button>`;
}).join(''));
const medanNama = p => `<div class="gn"><label>Gelar<input id="og" maxlength="14" list="gll" value="${esc(p ? p.gd : 'dr.')}"></label><label>Nama lengkap<input id="on" required maxlength="34" autocomplete="off" value="${esc(p ? polos(p.n) : '')}" placeholder="Rina Kartika"></label></div><datalist id="gll"><option>dr.</option><option>drg.</option><option>Dr. dr.</option><option>Prof. Dr. dr.</option></datalist><label>Gelar di belakang nama (opsional)<input id="ob" maxlength="40" autocomplete="off" value="${esc(p?.gb || '')}" placeholder="Misalnya: Sp.An-TI"></label><p class="s">Tampil sebagai <b id="pv">${esc(p ? lengkap(p) : 'dr. Rina Kartika')}</b></p>`;
const medan = () => ({ n: polos($('on').value.trim()), gd: $('og').value.trim(), gb: $('ob').value.trim().replace(/^,\s*/, '') });
const formDokter = p => buka(kepala(p ? 'Ubah dokter' : 'Tambah dokter') + `<form id="fDokter" data-i="${p?.id || ''}">${medanNama(p)}<button>${p ? 'Simpan' : 'Tambah dokter'}</button></form>${p ? p.id == dok().adm ? '<p class="xs" style="margin-top:12px">Admin tidak bisa dihapus.</p>' : `<button class="danger" style="width:100%;margin-top:10px" data-a="tanyaDokter" data-v="${p.id}">Hapus dokter</button>` : ''}`);
const formMulai = () => buka(kepala('Buat jadwal') + `<form id="fMulai"><label>Nama RS atau klinik<input id="mrs" required maxlength="34" placeholder="Contoh: RS Cempaka"></label><label>Departemen<select id="mdep">${[...OP, 'Lainnya'].map(o => `<option>${o}</option>`).join('')}</select></label><label id="mlainL" hidden>Nama departemen<input id="mlain" maxlength="28" placeholder="Misalnya: Hemodialisa"></label><p class="lbl">Nama kamu (admin, ikut dihitung sebagai dokter)</p>${medanNama()}<button>Buat jadwal</button></form>`);
const pesan = (i, l) => { const d = dok(); return `Halo ${i ? gelar(P(i)) : 'dokter semua'}, ini jadwal jaga ${[d.dep, d.rs].filter(Boolean).join(' ')} terbaru (${BU[M()]} ${Y()})${d.contoh ? ' - DATA CONTOH' : ''}.\n\nBuka di sini:\n${l}\n\nTidak perlu daftar akun. Kalau ada perubahan, saya kirim link baru.`; };
const undang = (i = 0) => { const s = pesan(i, buatLink(i)); buka(kepala('Bagikan jadwal') + `<label style="margin-top:12px">Kirim ke<select id="unS"><option value="0">Semua dokter, lewat grup</option>${dok().P.map(p => `<option value="${p.id}" ${p.id == i ? 'selected' : ''}>${esc(lengkap(p))}</option>`).join('')}</select></label><p id="unT">${esc(s)}</p><a class="wa" id="unA" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(s)}">${svg(IC.wa, 'width="18" height="18"')}Buka WhatsApp</a><button class="q" data-a="salin" style="width:100%;margin-top:8px">Salin pesan</button><p class="xs" style="margin-top:12px">Link berisi nama dan jadwal. Siapa pun yang menerimanya bisa membaca.</p>`); };

/* ---------- Lembar A4 ---------- */
const lembar = () => {
  const d = dok(), c = document.createElement('canvas'), w = c.width = 1654, h = c.height = 2339, x = c.getContext('2d'), L = 72, iw = w - 2 * L, ink = '#1d1d1f', soft = '#55555a', rd = '#c4001d', FF = '-apple-system, "SF Pro Display", Inter, "Helvetica Neue", Arial, sans-serif',
  F = (z, b) => x.font = `${b} ${z}px ${FF}`, T = (s, z, b, a, y, al = 'left', mw, f = ink) => { F(z, b); x.fillStyle = f; x.textAlign = al; x.fillText(s, a, y, mw); }, B = (X, Y, W, H, f, r = 18) => { x.fillStyle = f; x.beginPath(); x.roundRect(X, Y, W, H, r); x.fill(); },
  nama = (s, cx, cy, mw, z) => { F(z, 700); const l = []; for (const k of s.split(/\s+/)) { const g = l.length ? l.at(-1) + ' ' + k : k; if (l.length && x.measureText(g).width <= mw) l[l.length - 1] = g; else l.push(k); } const q = l.slice(0, 3); q.forEach((v, i) => T(v, z, 700, cx, cy + (i - (q.length - 1) / 2) * z * 1.2 + z * .35, 'center', mw)); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  T(d.rs || 'RS / Klinik', 54, 700, w / 2, 112, 'center', iw);
  T(`Jadwal Jaga ${d.dep}`, 36, 600, w / 2, 166, 'center', iw);
  T(`${BU[M()]} ${Y()}${d.contoh ? '  (DATA CONTOH)' : ''}`, 31, 500, w / 2, 214, 'center', iw, d.contoh ? rd : soft);
  const s = lihat(), g = 10, cw = (iw - 6 * g) / 7, rows = Math.ceil((wd(1) + nd(ym)) / 7), rh = 60, yd = h - 84 - d.P.length * rh, y0 = 296;
  HP.forEach((v, i) => T(v, 26, 700, L + i * (cw + g) + cw / 2, y0 - 16, 'center', cw, i == 6 ? rd : soft));
  const ch = Math.floor((yd - 92 - y0 - (rows - 1) * g) / rows);
  for (let t = 1; t <= nd(ym); t++) {
    const q = wd(1) + t - 1, X = L + q % 7 * (cw + g), Q = y0 + Math.floor(q / 7) * (ch + g), sl = pl().slot.map(j => s[(t - 1) * 3 + j]), a = sl[0];
    B(X, Q, cw, ch, harian() && a.length == 1 ? warna(a[0]) : '#f4f4f6');
    const at = Q + 62, tinggi = ch - 70;
    if (harian() && a.length == 1) nama(gelar(P(a[0])), X + cw / 2, at + tinggi / 2 - 4, cw - 20, 31);
    else if (harian() && !a.length) T('Kosong', 28, 700, X + cw / 2, at + tinggi / 2 + 4, 'center', cw, rd);
    else (harian() ? a.map(i => [i]) : sl).forEach((e, r, all) => {
      const R = tinggi / all.length, yy = at + r * R, n = Math.max(1, e.length), W0 = (cw - 14) / n;
      for (let z = 0; z < n; z++) { const i = e[z]; B(X + 7 + z * W0, yy, W0 - (n > 1 ? 4 : 0), R - 6, i ? warna(i) : '#fff', 10); T(i ? n > 1 ? ini(P(i)) : gelar(P(i)) : 'Kosong', Math.min(25, R * .5), 700, X + 7 + z * W0 + W0 / 2, yy + R / 2 + 5, 'center', W0 - 12, i ? ink : rd); }
    });
    T(t, 37, 700, X + 16, Q + 46, 'left', 60, merah(t) ? rd : ink);
    if (lib(t)) T(lib(t).replace('Cuti Bersama', 'CB'), 19, 600, X + cw - 12, Q + 40, 'right', cw - 78, rd);
  }
  T('Tanggal Jaga per Dokter', 30, 700, L, yd - 24);
  d.P.forEach((p, r) => { const yy = yd + r * rh, m = jaga(p.id); B(L, yy, iw, rh - 8, WR[p.c], 12); T(lengkap(p), 24, 700, L + 18, yy + 35, 'left', 480); T(m.map(t => tgl(t) + (harian() ? '' : pl().label[t % 3][0])).join(', ') || 'Belum ada jadwal', 24, 600, L + 520, yy + 35, 'left', iw - 660); T(m.length + ' jaga', 24, 700, L + iw - 18, yy + 35, 'right', 110); });
  T('Dokter Hub: Jadwal Jaga' + (harian() ? '' : '  ·  Baris atas: Pagi 07.00–19.00, baris bawah: Malam 19.00–07.00  ·  P = Pagi, M = Malam'), 20, 500, w / 2, h - 36, 'center', iw, soft);
  return c;
};
const jadiBlob = (c, t, q) => new Promise((r, x) => c.toBlob(b => b ? r(b) : x(new Error('gambar')), t, q));
const buatPdf = async () => {
  const c = lembar(), j = new Uint8Array(await (await jadiBlob(c, 'image/jpeg', .93)).arrayBuffer()), e = new TextEncoder(), out = [], off = []; let n = 0;
  const w = b => { b = typeof b == 'string' ? e.encode(b) : b; out.push(b); n += b.length; }, o = (i, s) => { off[i] = n; w(`${i} 0 obj\n${s}\nendobj\n`); };
  w('%PDF-1.4\n'); o(1, '<</Type/Catalog/Pages 2 0 R>>'); o(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); o(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');
  off[4] = n; w(`4 0 obj\n<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`); w(j); w('\nendstream\nendobj\n');
  const q = 'q 595 0 0 842 0 0 cm /I Do Q'; o(5, `<</Length ${q.length}>>\nstream\n${q}\nendstream`);
  const xr = n; w('xref\n0 6\n0000000000 65535 f \n' + off.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(out, { type: 'application/pdf' });
};
// HP: lembar bagikan bawaan. Komputer: unduhan biasa.
const kirimBerkas = async (b, nama) => {
  const f = new File([b], nama, { type: b.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name == 'AbortError') return false; }
  }
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
};
const namaBerkas = x => `jadwal-jaga-${BU[M()].toLowerCase()}-${Y()}.${x}`;

/* ---------- Aksi ---------- */
const baru = (rs, dep, p, contoh) => { const sid = acak(); for (const k in D) if (D[k].milik) delete D[k]; D[sid] = bersih({ sid, rs, dep, pola: 'hari', adm: 1, me: 1, id: p.length, milik: true, contoh, P: p.map((q, i) => ({ id: i + 1, c: i, ...q })), S: {} }); aktif = sid; ym = bulanIni(); fil = 0; undo = []; };
const aksi = {
  nav: v => { animTab = tab != v; tab = v; scrollTo(0, 0); },
  ym: v => { ym += Number(v); animCal = true; }, ym0: () => { ym = bulanIni(); animCal = true; },
  fil: v => { fil = fil == v ? 0 : Number(v); },
  hari: v => edit() && harian() ? aksi.slot((v - 1) * 3) : isiHari(Number(v)),
  slot: v => { slot = Number(v); slotAwal = JSON.stringify(dok()); isiSlot(); },
  isi: v => { const a = ubahSlot(slot), k = a.indexOf(Number(v)); k < 0 ? a.push(Number(v)) : a.splice(k, 1); simpan(); isiSlot(); },
  beres: () => { const t = slot; selesaiSlot(); harian() ? tutup() : isiHari(tgl(t)); },
  tutup, auto: () => { catat(); const n = isiOtomatis(), k = kosong().length; if (!n) undo.pop(); simpan(); say(n ? `${n} ${kata()} terisi${k ? `, ${k} perlu diisi manual` : ''}` : 'Tidak ada dokter yang punya jeda istirahat. Isi manual.'); },
  undo: () => { const x = undo.pop(); if (x) { const me = dok().me, b = JSON.parse(x); D[aktif] = { ...b, me: b.P.some(p => p.id == me) ? me : 0, bagi: dok().bagi, bagiW: dok().bagiW }; if (!P(fil)) fil = 0; simpan(); say('Perubahan terakhir diurungkan'); } },
  siapa: () => buka(kepala('Siapa kamu?') + '<p class="s" style="margin:6px 0 8px">Jagamu akan diberi garis tepi di kalender.</p>' + dok().P.map(p => `<button class="li" data-a="me" data-v="${p.id}">${chip(p.id)}<div><b>${esc(lengkap(p))}</b></div>${p.id == dok().me ? '<span class="tag">Terpilih</span>' : ''}</button>`).join('')),
  me: v => { dok().me = Number(v); simpan(); tutup(); },
  tambah: () => formDokter(), ubah: v => formDokter(P(v)),
  tanyaDokter: v => tanya('Hapus dokter?', `<b>${esc(lengkap(P(v)))}</b> dan semua tanggal jaganya akan dihapus. Masih bisa diurungkan dari Home.`, 'hapusDokter', v, 'Ya, hapus'),
  hapusDokter: v => { catat(); const i = Number(v), n = gelar(P(i)), d = dok(); for (const m in d.S) d.S[m] = d.S[m].map(a => a.filter(x => x != i)); d.P = d.P.filter(p => p.id != i); if (d.me == i) d.me = 0; if (fil == i) fil = 0; simpan(); tutup(); say(n + ' dihapus'); },
  penuh: () => aksi.paket(), paket: () => buka(kepala('Belum tersedia') + `<p style="margin-top:10px">Versi gratis berisi <b>1 departemen</b>, <b>${MAX} dokter</b> (termasuk 1 admin), dan pola 1 atau 2 shift.</p><p class="s" style="margin-top:8px">Tambahan departemen, dokter, dan pola 3 atau 4 shift menyusul.</p>`),
  pola: v => { if (dok().pola != v) { catat(); dok().pola = v; simpan(); say('Pola jaga: ' + pl().nama); } },
  cetak: () => { const c = lembar(); buka(kepala('Cetak atau kirim') + '<p class="s" style="margin-top:6px">PDF untuk dicetak, gambar untuk dikirim di WhatsApp.</p><div class="row" style="margin-top:12px"><button data-a="pdf">PDF</button><button class="q" data-a="png">Gambar</button></div><img id="sheet" alt="Pratinjau lembar jadwal jaga">'); $('sheet').src = c.toDataURL('image/png'); },
  pdf: async () => { try { await kirimBerkas(await buatPdf(), namaBerkas('pdf')); } catch { say('PDF gagal dibuat'); } },
  png: async () => { try { await kirimBerkas(await jadiBlob(lembar(), 'image/png'), namaBerkas('png')); } catch { say('Gambar gagal dibuat'); } },
  undang: () => undang(), salin: async () => { try { await navigator.clipboard.writeText($('unT').textContent); tandaBagi(); say('Pesan disalin, tempel di WhatsApp'); } catch { say('Gagal menyalin. Tekan lama teksnya.'); } },
  tempel: () => buka(kepala('Buka link jadwal') + '<form id="fTempel"><label>Tempel pesan atau link dari admin<textarea id="tl" required rows="4" placeholder="Tempel di sini"></textarea></label><button>Buka jadwal</button></form>'),
  mulai: () => { const m = milikku(); m && !m.contoh ? say('Kamu sudah punya jadwal di HP ini') : formMulai(); },
  contoh: () => { const N = ['Laras Puspita', 'Sinta Lestari', 'Raka Pradipta', 'Citra Novita', 'Dimas Satria', 'Tika Anjani']; baru('RS Contoh', 'Anestesi', N.map(n => ({ n, gd: 'dr.', gb: 'Sp.An-TI' })), true); isiOtomatis(); tab = 'home'; simpan(); scrollTo(0, 0); },
  pilih: v => { if (D[v]) { aktif = v; undo = []; fil = 0; tab = 'home'; ym = bulanIni(); simpan(); scrollTo(0, 0); } },
  tanyaBuang: () => tanya('Hapus dari HP ini?', 'Jadwal hanya hilang dari HP ini. Kamu bisa membukanya lagi lewat link admin.', 'buang', '', 'Ya, hapus'),
  tanyaHapus: () => tanya('Hapus semua jadwal?', 'Semua dokter dan jadwal di HP ini akan dihapus permanen. Simpan cadangan dulu kalau masih dibutuhkan.', 'buang', '', 'Ya, hapus permanen'),
  buang: () => { delete D[aktif]; aktif = Object.keys(D)[0] || ''; undo = []; fil = 0; tab = 'home'; simpan(); tutup(); say('Jadwal dihapus dari HP ini'); },
  cadang: async () => { try { if (await kirimBerkas(new Blob([JSON.stringify({ app: 'dokter-hub', v: 1, data: dok() })], { type: 'application/json' }), `cadangan-dokter-hub-${new Date().toLocaleDateString('sv')}.json`)) say('Cadangan dibuat'); } catch { say('Cadangan gagal dibuat'); } },
  pulih: () => { const m = milikku(); m && !m.contoh ? tanya('Pulihkan cadangan?', 'Jadwal adminmu yang sekarang di HP ini akan diganti dengan isi cadangan.', 'pilihBerkas', '', 'Pilih file cadangan') : $('berkas').click(); },
  pilihBerkas: () => { tutup(); $('berkas').click(); },
  pasang: async () => { const p = pasang; pasang = null; await p?.prompt(); }, ulang: simpan
};
const selesaiSlot = () => { if (slot === null) return; if (slotAwal != JSON.stringify(dok())) { undo.push(slotAwal); if (undo.length > 30) undo.shift(); } slot = null; };
const TANPA = new Set(['hari', 'slot', 'isi', 'siapa', 'tambah', 'ubah', 'penuh', 'paket', 'cetak', 'pdf', 'png', 'undang', 'salin', 'tempel', 'mulai', 'tanyaDokter', 'tanyaBuang', 'tanyaHapus', 'pulih', 'cadang', 'tutup', 'beres']);
document.addEventListener('click', e => {
  if (e.target == $('dlg')) return tutup();
  if (e.target.closest('#unA')) return tandaBagi();
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a; aksi[a](b.dataset.v ?? ''); if (!TANPA.has(a)) draw();
});
document.addEventListener('input', e => { if (['og', 'on', 'ob'].includes(e.target.id)) { const m = medan(); $('pv').textContent = lengkap({ ...m, n: m.n || 'Rina Kartika' }); } });
document.addEventListener('change', async e => {
  const i = e.target.id, v = e.target.value;
  if (i == 'rs' || i == 'lain') { catat(); dok()[i == 'rs' ? 'rs' : 'dep'] = v.trim(); simpan(); draw(); }
  if (i == 'depS') { catat(); dok().dep = v == 'Lainnya' ? '' : v; simpan(); draw(); $('lain')?.focus(); }
  if (i == 'mdep') { $('mlainL').hidden = v != 'Lainnya'; $('mlain').required = v == 'Lainnya'; }
  if (i == 'unS') { undang(Number(v)); $('unS').focus(); }
  if (i == 'berkas') {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let b = null; try { const x = f.size < 5e6 && JSON.parse(await f.text()); b = x?.app == 'dokter-hub' ? bersih(x.data) : null; } catch { }
    if (!b) return say('File cadangan tidak dikenali');
    for (const k in D) if (D[k].milik) delete D[k];
    b.milik = true; D[b.sid] = b; aktif = b.sid; undo = []; fil = 0; tab = 'home'; ym = bulanIni(); simpan(); draw(); say('Cadangan dipulihkan');
  }
});
$('dlg').addEventListener('close', () => { selesaiSlot(); draw(); });
document.addEventListener('submit', e => {
  e.preventDefault(); const id = e.target.id;
  if (id == 'fTempel') { if (terima($('tl').value.replace(/\s+/g, ' '))) tutup(); return; }
  const u = medan(); if (!u.n) return say('Nama belum diisi');
  if (id == 'fMulai') { baru($('mrs').value.trim(), $('mdep').value == 'Lainnya' ? $('mlain').value.trim() : $('mdep').value, [u], false); tab = 'dokter'; simpan(); tutup(); navigator.storage?.persist?.(); say('Jadwal dibuat. Sekarang tambahkan dokter.'); return; }
  const i = Number(e.target.dataset.i), d = dok(); 
  if (!i && d.P.length >= MAX) return aksi.penuh();
  catat();
  if (i) Object.assign(P(i), u); else { const w = d.P.map(p => p.c); d.P.push({ id: ++d.id, ...u, c: Math.max(0, WR.findIndex((_, x) => !w.includes(x))) }); }
  simpan(); tutup(); say(i ? 'Data dokter disimpan' : gelar(u) + ' ditambahkan');
});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pasang = e; if (tab == 'akun') draw(); });
addEventListener('storage', e => { if (e.key == KUNCI && !$('dlg').open) { muat(); undo = []; draw(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('dlg').open && !/INPUT|SELECT/.test(document.activeElement?.tagName)) draw(); });
const cekAlamat = () => { if (location.hash.startsWith('#j=')) { const s = location.hash; history.replaceState(null, '', location.pathname); tutup(); terima(s); return true; } };
addEventListener('hashchange', () => { if (cekAlamat()) draw(); });

muat(); cekAlamat(); draw();

/* ---------- Layar pembuka ---------- */
const sp = $('dhSplash');
if (sp) {
  const hilang = () => { sp.classList.add('hide'); setTimeout(() => sp.remove(), 550); };
  let sudah = false; try { sudah = !!sessionStorage.getItem('dokterhub-buka'); sessionStorage.setItem('dokterhub-buka', '1'); } catch { }
  if (sudah || matchMedia('(prefers-reduced-motion:reduce)').matches) sp.remove(); else { sp.addEventListener('click', hilang); setTimeout(hilang, 2000); }
}
if ('serviceWorker' in navigator && location.protocol == 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
