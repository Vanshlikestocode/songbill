import { Theatre } from './theatre.js';
import { Cast, band } from './cast.js';
import { Diary, dayKey } from './diary.js';
import { Ear, Trust, able } from './listen.js';
import { sunAltitude, season, guessPlace } from './sun.js';
import { picture, portrait, Replay, choose, longDate, mime } from './bill.js';

const $ = (id) => document.getElementById(id), json = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };
const clock = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), STAY = 180e3, CLIP = 8 * 32000, calm = matchMedia('(prefers-reduced-motion: reduce)');
const safe = { getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, setItem: (k, v) => localStorage.setItem(k, v), removeItem: (k) => { try { localStorage.removeItem(k); } catch { /* private mode */ } } };
const pref = (k, v) => { if (v === undefined) return JSON.parse(safe.getItem('songbill-' + k) || 'null'); try { safe.setItem('songbill-' + k, JSON.stringify(v)); } catch { /* kept for this visit only */ } };
const say = (t) => { if ($('status').textContent !== t) $('status').textContent = t; };

const [birds, zones] = await Promise.all([json('birds/birds.json'), json('zones.json')]), cast = new Cast(birds), diary = new Diary(safe);
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, town = (z) => z.split('/').pop().replaceAll('_', ' ');
let place = pref('place') || (zones[zone] ? { lat: zones[zone][0], lon: zones[zone][1], name: town(zone), guessed: true } : { ...guessPlace(), name: 'somewhere in your time zone' });
let theatre = null; try { theatre = new Theatre($('stage'), birds, calm.matches); } catch { document.body.classList.add('flat'); }
calm.addEventListener('change', () => theatre && (theatre.still = calm.matches));
let mode = 'sample', ctx = null, names = null, sample = null, shown = null, keepSound = false; const trust = new Trust(), clips = new Map(), taping = new Map();

// ---- light: the real sun where you are
const light = (t = new Date(), p = place) => theatre?.stage.setTime(sunAltitude(t, p.lat, p.lon), season(t, p.lat));
setInterval(() => mode === 'listen' && light(), 120e3);

// cards sit on the lower part of the stage; the branch moves up out of their way and stays there until the cards change for good
let covered = 0; const uncover = () => { covered = 0; };
new ResizeObserver(() => { const n = $('front').offsetHeight; if (n > covered) theatre?.stage.cover(covered = n); }).observe($('front')); addEventListener('resize', uncover);

// ---- caption: who is singing
function caption(b) {
  if (shown?.sci === b?.sci && shown?.over === b?.over) return; shown = b && { ...b, at: performance.now() }; $('slip').hidden = !b; if (!b) return; $('undone').hidden = true; $('who').hidden = false;
  $('over').textContent = b.over; $('name').textContent = b.name; $('sub').textContent = b.sci; $('no').hidden = !b.shade; $('not').hidden = mode !== 'listen'; $('slip').classList.remove('in'); void $('slip').offsetWidth; $('slip').classList.add('in');
  $('stage').setAttribute('aria-label', `Paper theatre. On the branch: ${[...(theatre?.on.values() || [])].map((a) => a.name).join(', ') || b.name}`); if (!theatre) flat(b);
}
async function flat(b) { const c = $('still'), o = el('canvas', { width: c.width, height: c.height }); await portrait(o.getContext('2d'), birds, b, 0, 0, c.width, c.height); if (shown?.sci !== b.sci) return; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(o, 0, 0); }

// ---- the sample dawn: a real recording with the birds named by people, always marked Sample
const SAMPLE = place.lon < -30 && place.lat > 12 ? { file: 'pennsylvania', where: 'Pennsylvania, 27 April 2018', t: '2018-04-27T10:20Z', lat: 40, lon: -79.3 } : { file: 'poland', where: 'Poland, 20 April 2021', t: '2021-04-20T03:55Z', lat: 52.7, lon: 23.9 };
async function playSample(loud) {
  mode = 'sample'; theatre?.clear(); caption(null); $('tag').textContent = 'Sample'; document.body.dataset.mode = 'sample'; if (!$('listen').disabled) say(`Sample dawn: ${SAMPLE.where}`); light(new Date(SAMPLE.t), SAMPLE);
  const run = (sample = { t: 0, in: new Set(), loud, ...(await json(`sample/${SAMPLE.file}.json`)) }); $('hear').textContent = loud ? 'Stop the sound' : 'Hear the sample dawn'; if (!loud) return void quietSample();
  $('sound').src = `sample/${SAMPLE.file}.mp3`; await $('sound').play().catch(() => { if (run === sample) { run.loud = false; $('hear').textContent = 'Hear the sample dawn'; say('The sound would not start. Check the volume, then try again.'); } });
}
const quietSample = () => { $('sound').pause(); };
function stepSample(dt) {
  const s = sample; if (!s) return 0; s.t = s.loud ? $('sound').currentTime : s.t + dt; let top = 0;
  for (const [id, b] of Object.entries(s.birds)) if (!s.in.has(id) && s.t >= b.at - 2.4) { s.in.add(id); const d = { sci: birds[id].sci, name: NAMES[id], id }; if (theatre) theatre.enter(d.sci, id, false, d); else caption({ ...d, over: 'In the sample' }); }
  const best = [...(theatre?.on.values() || [])].filter((a) => a.down).sort((a, b) => b.voice - a.voice)[0]; if (best?.voice > 0.4 && (!shown || performance.now() - shown.at > 3500)) caption({ ...best, over: 'In the sample' });
  for (const id in s.birds) top = Math.max(top, +s.birds[id].lv[s.t * s.rate | 0] || 0); if (s.t >= s.seconds || (s.loud && $('sound').ended)) { sample = null; playSample(false); } return top / 9;
}
const NAMES = Object.fromEntries(Object.entries(await json('birds/credits.json')).map(([k, v]) => [k, v.name]));

// ---- listening
const ear = new Ear({
  progress: (n, total) => say(`Fetching the ear: ${n / 1e6 | 0} of ${Math.round((total || 75.4e6) / 1e6)} MB. This happens once.`), heard, lost: () => stop('The microphone stopped. Press Listen to start again.'), fault: () => say('The ear stumbled on that second. Still listening.'), chunk: tape,
});
const info = (i) => { const sci = names.sci[i], name = names.en[i]; return { sci, name, ...cast.of(sci, name) }; };
function heard(list, adj) {
  if (mode !== 'listen') return; const now = Date.now(), t = performance.now(); if (light.day !== dayKey(now)) { light.day = dayKey(now); clips.clear(); }
  if (theatre) for (const a of theatre.on.values()) trust.heard(a.k, adj.get(a.i) || 0, a.voice > 0.2);
  for (const i of list) {
    const b = info(i); if (diary.barred(b.sci, now)) continue; const news = diary.heard(b.sci, b.name, now), on = theatre?.on.get(b.sci); if (on) on.seen = t; const over = news === 'life' ? 'First time here. Sounds like' : 'Sounds like';
    if (theatre && !theatre.has(b.sci)) theatre.enter(b.sci, b.id, b.shade, { ...b, i, note: noteAct }).then((a) => a && mode === 'listen' && caption({ ...b, over })); else if (news || !shown || t - shown.at > 6000) caption({ ...b, over: shown?.sci === b.sci ? shown.over.replace(/^Last heard.*/, 'Sounds like') : over });
  }
  if (diary.full) return say('Listening, but this browser has no room left to keep the programme.');
  if (ear.ms > 1000) return say('This device is running behind, so birds may be missed. Closing other apps can help.'); // slower than one check a second skips sound
  say(theatre?.on.size || shown ? 'Listening' : 'Listening. The stage stays empty until a bird sings.');
}
function noteAct(a) { const t = Date.now(); diary.act({ sci: a.sci, name: a.name, id: a.id, shade: a.shade, t, env: a.env }); if (!keepSound) return; const parts = taping.get(a.k); taping.delete(a.k); if (parts) { const x = new Float32Array(CLIP); let n = 0; for (const p of parts.slice(-80)) { x.set(p, n); n += p.length; } clips.set(t, x); if (clips.size > 12) clips.delete(clips.keys().next().value); } }
function tape(c) { if (keepSound && theatre) for (const a of theatre.on.values()) if (a.down && a.note) { if (!taping.has(a.k)) taping.set(a.k, []); taping.get(a.k).push(c); } }
function tend() { // birds that have been silent for a while leave
  if (mode !== 'listen') return; const t = performance.now(); if (theatre) for (const a of theatre.on.values()) if (t - a.seen > STAY) { theatre.leave(a.k); trust.forget(a.k); }
  if (!shown) return; const b = diary.peek(dayKey(Date.now())).birds[shown.sci], idle = b ? Date.now() - b.last : 1e9; if (idle > STAY + 5000) caption(null); else if (idle > 20e3) $('over').textContent = shown.over = `Last heard at ${clock(b.last)}`;
}
setInterval(tend, 2000);

const WHY = { NotAllowedError: ['The microphone is blocked', 'Songbill needs it to hear the birds. Allow the microphone for this page in your browser, then try again.'], NotFoundError: ['No microphone found', 'Plug one in, or use a phone, tablet or laptop that has one, then try again.'], NotReadableError: ['The microphone is busy', 'Another app may be using it. Close that app, then try again.'] };
function trouble(h, p) { $('title').textContent = h; $('lead').textContent = p; $('listen').textContent = 'Try again'; $('listen').disabled = false; document.body.classList.add('trouble'); $('start').hidden = false; }
let wake = null; const awake = async () => { try { if (mode === 'listen' && document.visibilityState === 'visible') wake = await navigator.wakeLock?.request('screen'); } catch { /* the screen may dim; nothing else changes */ } };
document.addEventListener('visibilitychange', awake);
async function listen() {
  if (!able()) return trouble('This browser cannot listen', 'It is missing something Songbill needs. A current Chrome, Edge, Firefox or Safari will work. The sample dawn plays here all the same.');
  $('listen').disabled = true; $('listen').textContent = 'Getting ready'; $('sound').pause(); if (sample) sample.loud = false; $('hear').textContent = 'Hear the sample dawn'; say('Asking for the microphone');
  try { ctx ||= new AudioContext(); ctx.resume(); await ear.mic(ctx); } catch (e) { const w = WHY[e.name] || ['The microphone did not start', 'Try again, or reload the page.']; say(w[0]); return trouble(...w); }
  try { say('Waking the ear'); names ||= await json('names.json'); await ear.load(names, place); } catch { ear.stop(); say('The ear did not arrive'); return trouble('The ear did not arrive', navigator.onLine ? 'The download was cut short. Try again in a moment.' : 'You are offline, and it has to be fetched once first. Connect, then try again.'); }
  if (!ear.sound) return; // stopped while loading
  mode = 'listen'; sample = null; theatre?.clear(); caption(null); uncover(); light(); document.body.dataset.mode = 'listen'; document.body.classList.remove('trouble'); $('tag').textContent = 'Live'; $('start').hidden = true; $('stop').hidden = false; $('stop').focus(); say('Listening. The stage stays empty until a bird sings.'); awake();
}
function stop(why) { ear.stop(); uncover(); wake?.release?.(); $('start').hidden = false; $('stop').hidden = true; $('listen').disabled = false; $('listen').textContent = 'Listen at my window'; $('title').textContent = 'Songbill'; $('lead').textContent = LEAD; playSample(false).then(() => why && say(why)); $('listen').focus(); }
const LEAD = $('lead').textContent; $('listen').onclick = listen; $('stop').onclick = () => stop(); $('hear').onclick = () => playSample(!sample?.loud);
$('not').onclick = () => remove(shown.sci, shown.name);
function remove(sci, name) {
  const undo = diary.not(sci, Date.now()); theatre?.leave(sci); trust.forget(sci); shown = null; $('slip').hidden = false; $('who').hidden = true; $('undone').hidden = false; $('gone').textContent = `${name} is off today's programme and playbill.`; const mine = (remove.id = {});
  $('undo').onclick = () => { undo(); caption(null); $('slip').hidden = true; if ($('programme').open) programme(); }; setTimeout(() => { if (remove.id === mine && !shown) $('slip').hidden = true; }, 9000); if ($('programme').open) programme(); else $('undo').focus();
}

// ---- the pit: a strip of the last seconds of sound
const strip = $('strip'), sg = strip.getContext('2d'), past = []; let gather = 0, peak = 0, sung = 0;
function drawStrip(level, voice, dt) {
  gather += dt; peak = Math.max(peak, level); sung = Math.max(sung, voice); if (gather < 0.05) return; gather = 0; past.push([peak, sung]); peak = sung = 0; const w = strip.width = strip.clientWidth * 2, h = strip.height = strip.clientHeight * 2, n = w / 8 | 0; while (past.length > n) past.shift();
  past.forEach(([l, v], i) => { const x = w - (past.length - i) * 8, b = Math.max(3, l * h * 0.92); sg.fillStyle = v > 0.12 ? '#ff6b42' : '#f0c98a'; sg.fillRect(x, (h - b) / 2, 5, b); });
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (document.querySelector('dialog[open]') && $('bill').open) return; let level = 0, top = 0;
  if (mode === 'listen' && ear.sound) { ear.sound.read(); level = ear.sound.band(1000, 9000, dt).level; } else if (mode === 'sample') level = stepSample(dt);
  const voice = mode === 'listen' ? (a, d) => { const v = ear.sound?.band(...band(a.id, a.shade), d); return v && trust.ok(a.k) ? v : null; } : (a) => ({ level: (+sample?.birds[a.id]?.lv[sample.t * sample.rate | 0] || 0) / 9, pitch: 0.6 });
  if (theatre) { theatre.update(dt, voice); for (const a of theatre.on.values()) top = Math.max(top, a.voice); } drawStrip(level, top, dt);
}
addEventListener('pointermove', (e) => { if (theatre && !calm.matches) { theatre.stage.look.tx = e.clientX / innerWidth * 2 - 1; theatre.stage.look.ty = 1 - e.clientY / innerHeight * 2; } });

// ---- sheets
for (const d of document.querySelectorAll('dialog')) { d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.shut')) d.close(); }); }
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const face = (b) => { const c = el('canvas', { width: 220, height: 170 }); portrait(c.getContext('2d'), birds, b, 4, 4, 212, 162).catch(() => {}); c.setAttribute('aria-hidden', 'true'); return c; };
const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
function programme() {
  const today = Object.entries(diary.peek(dayKey(Date.now())).birds).sort((a, b) => a[1].first - b[1].first), life = diary.life().sort((a, b) => a.name.localeCompare(b.name));
  $('today').replaceChildren(...today.map(([sci, b]) => { const c = cast.of(sci, b.name); return el('li', {}, face(c), el('div', {}, el('h3', { textContent: b.name }), el('p', { textContent: `${b.n === 1 ? 'One visit' : b.n + ' visits'}, first at ${clock(b.first)}${c.shade ? '. No portrait yet' : ''}` })), el('button', { className: 'small', textContent: 'Not this bird', ariaLabel: `Not this bird: ${b.name}`, onclick: () => remove(sci, b.name) })); })); $('none').hidden = !!today.length;
  $('life').replaceChildren(...life.map((b) => el('li', {}, face(cast.of(b.sci, b.name)), el('div', {}, el('h3', { textContent: b.name }), el('p', { textContent: `Since ${new Date(b.first).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}, on ${b.days} ${b.days === 1 ? 'day' : 'days'}` }), el('p', { className: 'seasons', textContent: 'Heard in ' + SEASONS.filter((s) => [...b.months].some((m) => season(new Date(2026, m, 15), place.lat) === s)).join(', ') }))))); $('lifehead').textContent = `Every bird so far (${life.length})`; $('lifepart').hidden = !life.length;
}
for (const id of ['opentruth', 'opentruth2']) $(id).onclick = () => { $('programme').close(); $('truth').showModal(); };
$('openprogramme').onclick = () => { programme(); $('programme').showModal(); };

let replay = null, day = null, billKey = ''; const file = (blob, name) => { const f = new File([blob], name, { type: blob.type }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {}); const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60e3); };
async function bill() {
  const key = diary.latest(Date.now()); day = diary.peek(key); const list = Object.entries(day.birds).sort((a, b) => a[1].first - b[1].first).map(([sci, b]) => ({ sci, ...b, ...cast.of(sci, b.name) })); const date = list[0]?.first; $('h-bill').textContent = !date || key === dayKey(Date.now()) ? 'Today’s playbill' : 'Last playbill'; billKey = key; $('nobill').hidden = !!list.length; $('billbody').hidden = !list.length; $('bill').showModal(); if (!list.length) return;
  $('replay').hidden = true; $('poster').hidden = false; $('poster').setAttribute('aria-label', `Playbill for ${longDate(date)}: ${list.map((b) => b.name).join(', ')}`); const can = !!theatre && day.acts.length > 0; $('play').hidden = !can; $('savevideo').hidden = !can || !mime(); $('withsound').parentElement.hidden = !can || !clips.size; $('withsound').checked = false; $('billnote').textContent = can ? '' : 'The replay appears once a bird has sung on stage for a few seconds.'; await picture($('poster'), birds, list, date);
}
$('openbill').onclick = bill; $('savepicture').onclick = () => $('poster').toBlob((b) => file(b, `songbill-${billKey}.png`), 'image/png');
async function run(record) {
  $('poster').hidden = true; $('replay').hidden = false; replay ||= new Replay($('replay'), birds, place, calm.matches); replay.place = place; $('play').disabled = $('savevideo').disabled = true; const acts = choose(day.acts); let blob = null;
  try { blob = await replay.play(acts, { record, clips: $('withsound').checked ? clips : null, tick: (k) => ($('billnote').textContent = record ? `Making the video: ${k * 100 | 0}%` : `Replay of ${acts.length} ${acts.length === 1 ? 'bird' : 'birds'}, first heard at ${clock(acts[0].t)}`) }); } catch { $('billnote').textContent = 'The replay did not work on this device. The picture still does.'; }
  $('play').disabled = $('savevideo').disabled = false; if (!$('bill').open) return; if (blob) { file(blob, `songbill-${billKey}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`); $('billnote').textContent = 'The video is ready.'; }
}
$('play').onclick = () => run(false); $('savevideo').onclick = () => run(true); $('bill').addEventListener('close', () => replay?.stop());

function where() { $('place').textContent = place.guessed ? `${place.name}, guessed from your clock` : place.name; $('zone').value = place.zone || (place.guessed ? zone : ''); }
function setPlace(p) { place = p; pref('place', p); where(); ear.setPlace(p); if (mode === 'listen') light(); }
$('zone').append(el('option', { value: '', textContent: 'Choose the nearest place' }), ...Object.keys(zones).sort().map((z) => el('option', { value: z, textContent: z.replaceAll('_', ' ').replaceAll('/', ', ') })));
$('zone').onchange = (e) => { const z = e.target.value; if (z) setPlace({ lat: zones[z][0], lon: zones[z][1], name: town(z), zone: z }); };
$('locate').onclick = () => { $('placenote').textContent = 'Finding your place'; if (!navigator.geolocation) return void ($('placenote').textContent = 'This browser cannot share its location. Choose the nearest place instead.'); navigator.geolocation.getCurrentPosition(({ coords: c }) => { setPlace({ lat: Math.round(c.latitude * 10) / 10, lon: Math.round(c.longitude * 10) / 10, name: 'This device’s location, to about 10 km' }); $('placenote').textContent = 'Saved on this device.'; }, () => ($('placenote').textContent = 'No location was shared. Choose the nearest place instead.'), { timeout: 15000, maximumAge: 864e5 }); };
$('opensettings').onclick = $('changeplace').onclick = () => { where(); $('settings').showModal(); };
$('keepsound').onchange = (e) => { keepSound = e.target.checked; if (!keepSound) { clips.clear(); taping.clear(); } };
$('full').hidden = !document.fullscreenEnabled; $('full').onclick = () => { $('settings').close(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
$('erase').onclick = (e) => { if (e.target.dataset.sure) { diary.clear(); clips.clear(); e.target.dataset.sure = ''; e.target.textContent = 'Erased'; } else { e.target.dataset.sure = '1'; e.target.textContent = 'Erase every bird and day? Press again'; } };
json('birds/credits.json').then((c) => $('plates').replaceChildren(...Object.values(c).map((b) => el('li', {}, el('a', { href: b.url, target: '_blank', rel: 'noreferrer', textContent: b.name }), `: ${b.by}. ${b.licence}.`))));

for (const b of document.querySelectorAll('button:disabled')) b.disabled = false; // they start disabled so an early press is not lost
where(); $('near').textContent = place.guessed ? `near ${place.name}` : place.name; playSample(false); requestAnimationFrame(frame); document.body.classList.add('ready');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
