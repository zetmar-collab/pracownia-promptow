'use strict';
const $ = id => document.getElementById(id);
const KEY = 'pracownia-pwa-v1';
const normalize = s => String(s).toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function validPrompt(p) { return p && typeof p.id === 'string' && p.id.startsWith('own-') && typeof p.title === 'string' && !!p.title.trim() && p.title.length <= 160 && typeof p.prompt === 'string' && !!p.prompt.trim() && p.prompt.length <= 50000 && ['category','style','description'].every(k => p[k] === undefined || typeof p[k] === 'string') && (p.tags === undefined || (Array.isArray(p.tags) && p.tags.every(t => typeof t === 'string'))); }
const raw = read(KEY, {});
const saved = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
let own = Array.isArray(saved.own) ? saved.own.filter(validPrompt) : [];
let favorites = new Set((Array.isArray(saved.favorites) ? saved.favorites : read('pracownia-prompty-993-favorites', [])).filter?.(x => typeof x === 'string') || []);
let mix = Array.isArray(saved.mix) ? saved.mix.filter(x => typeof x === 'string') : [];
let base = [], view = 'all', style = '', page = 1, editing = null, selected = null, deferredInstall = null, confirmResolve;
const size = 18;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function toast(message) { $('toast').textContent = message; $('toast').classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => $('toast').classList.remove('show'), 3500); }
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, own, favorites: [...favorites], mix, output: $('output').value, instructions: $('instructions').value, mode: $('mixMode').value, theme: document.body.classList.contains('dark') })); return true; }
  catch { toast('Brak miejsca na zapis. Wyeksportuj dane, aby zachować zmiany.'); return false; }
}
function all() { return [...base, ...own]; }
function find(id) { return own.find(p => p.id === id) || base.find(p => p.id === id); }
function confirmAction(title, text, label = 'Potwierdź') {
  $('confirmTitle').textContent = title; $('confirmText').textContent = text; $('confirmYes').textContent = label;
  $('confirm').showModal(); return new Promise(resolve => { confirmResolve = resolve; });
}
function finishConfirm(value) { $('confirm').close(); confirmResolve?.(value); confirmResolve = null; }
$('confirmYes').onclick = () => finishConfirm(true); $('confirmNo').onclick = () => finishConfirm(false);
$('confirm').addEventListener('cancel', e => { e.preventDefault(); finishConfirm(false); });
async function copyText(text) {
  if (!text.trim()) { toast('Najpierw dodaj treść promptu.'); return; }
  try { await navigator.clipboard.writeText(text); toast('Prompt skopiowany. Wklej go w wybranym czacie.'); }
  catch { const t = el('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; const parent = document.querySelector('dialog[open]') || document.body; parent.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); toast(ok ? 'Prompt skopiowany.' : 'Zaznacz tekst promptu i skopiuj go ręcznie.'); }
}
function categories() {
  const previous = $('category').value, names = [...new Set(all().map(p => p.category || 'Moje inspiracje'))].sort((a,b) => a.localeCompare(b,'pl'));
  $('category').replaceChildren(new Option('Wszystkie kategorie', '')); $('categoryList').replaceChildren();
  names.forEach(c => { $('category').add(new Option(c,c)); const option = el('option'); option.value = c; $('categoryList').append(option); });
  if (names.includes(previous)) $('category').value = previous;
}
function styleTabs() {
  const names = ['', 'Realistyczne', 'Anime', 'Fantasy', 'Animowane / Bajkowe', 'Komiksowe', 'Dla dzieci (ebook)', 'Kody ChatGPT'];
  $('styles').replaceChildren();
  names.forEach(s => { const b = el('button', s === style ? 'active' : '', s || 'Wszystkie style'); b.setAttribute('aria-pressed', s === style); b.onclick = () => { style = s; page = 1; styleTabs(); render(); }; $('styles').append(b); });
}
function rows() {
  const q = normalize($('search').value.trim()), category = $('category').value;
  const out = all().filter(p => (view !== 'own' || p.id.startsWith('own-')) && (view !== 'favorites' || favorites.has(p.id)) && (!category || p.category === category) && (!style || p.style === style || (style === 'Kody ChatGPT' && /^\//.test(p.prompt))) && (!q || normalize([p.title,p.prompt,p.category,p.description,p.style,...(p.tags || [])].join(' ')).includes(q)));
  if ($('sort').value === 'az') out.sort((a,b) => a.title.localeCompare(b.title,'pl',{numeric:true}));
  if ($('sort').value === 'new') out.sort((a,b) => (b.created || 0) - (a.created || 0));
  return out;
}
function makeButton(text, cls, action, label) { const b = el('button',cls,text); b.onclick = action; if (label) b.setAttribute('aria-label',label); return b; }
function render() {
  const filtered = rows(), pages = Math.max(1,Math.ceil(filtered.length / size)); page = Math.min(page,pages);
  $('grid').replaceChildren();
  filtered.slice((page-1)*size,page*size).forEach(p => {
    const active = mix.includes(p.id), card = el('article','card' + (active ? ' selected' : ''));
    const top = el('div','card-top'), pill = el('span','category-pill',p.category || 'Moje inspiracje'); pill.title = p.category || '';
    const fav = makeButton(favorites.has(p.id) ? '♥' : '♡','favorite',() => { favorites.has(p.id) ? favorites.delete(p.id) : favorites.add(p.id); persist(); render(); },'Ulubione: '+p.title); fav.setAttribute('aria-pressed',favorites.has(p.id)); top.append(pill,fav);
    const tags = el('div','tags'); (p.tags || []).slice(0,3).forEach(t => tags.append(el('span','tag',t)));
    if (p.id.startsWith('own-')) tags.append(el('span','tag','Mój prompt'));
    const actions = el('div','card-actions'); const add = makeButton(active ? '✓ W mikserze' : '＋ Do miksera','',() => toggleMix(p.id),'Dodaj lub usuń z miksera: '+p.title); add.setAttribute('aria-pressed',active);
    actions.append(add,makeButton('Podgląd','details',() => openDetail(p),'Podgląd: '+p.title),makeButton('Kopiuj ↗','copy-card',() => copyText(p.prompt),'Kopiuj: '+p.title));
    card.append(top,el('h3','',p.title),el('p','prompt-preview',p.prompt),tags,actions);
    if (p.id.startsWith('own-')) { const a = el('div','own-actions'); a.append(makeButton('Edytuj','text-btn',() => openEditor(p)),makeButton('Usuń','text-btn',() => deletePrompt(p))); card.append(a); }
    $('grid').append(card);
  });
  $('empty').hidden = filtered.length !== 0 || !base.length;
  $('count').textContent = filtered.length ? `${(page-1)*size+1}–${Math.min(page*size,filtered.length)} z ${filtered.length} promptów` : '0 promptów';
  $('resultCount').textContent = filtered.length; $('totalBadge').textContent = all().length; $('ownBadge').textContent = own.length; $('favoriteBadge').textContent = all().filter(p => favorites.has(p.id)).length;
  $('page').textContent = `${page} / ${pages}`; $('prev').disabled = page === 1; $('next').disabled = page >= pages;
  $('mixBadge').textContent = mix.length; $('mobileMixCount').textContent = mix.length;
  $('viewTitle').firstChild.textContent = {all:'Biblioteka promptów ',favorites:'Twoje ulubione ',own:'Moje prompty '}[view];
}
function toggleMix(id) { if (mix.includes(id)) mix = mix.filter(x => x !== id); else { mix.push(id); toast('Dodano do miksera. Możesz dołożyć kolejne inspiracje.'); } persist(); render(); renderIngredients(); }
function renderIngredients() {
  $('ingredientCount').textContent = `(${mix.length})`; $('ingredients').replaceChildren();
  if (!mix.length) $('ingredients').append(el('div','ingredient-empty','Mikser czeka na pomysły. Zamknij okno i wybierz „＋ Do miksera” przy dowolnym prompcie.'));
  mix.forEach((id,i) => { const p = find(id); if (!p) return; const row = el('div','ingredient'), controls = el('div','ingredient-controls');
    const move = delta => { [mix[i],mix[i+delta]] = [mix[i+delta],mix[i]]; persist(); renderIngredients(); };
    const up = makeButton('↑','',() => move(-1),'Przesuń w górę: '+p.title); up.disabled = i === 0;
    const down = makeButton('↓','',() => move(1),'Przesuń w dół: '+p.title); down.disabled = i === mix.length-1;
    controls.append(up,down,makeButton('×','',() => toggleMix(id),'Usuń składnik: '+p.title));
    row.append(el('span','number',String(i+1).padStart(2,'0')),el('span','ingredient-title',p.title),controls); $('ingredients').append(row);
  });
}
function openComposer() { renderIngredients(); $('composer').showModal(); }
function outputChanged() { $('charCount').textContent = `${$('output').value.length.toLocaleString('pl')} znaków`; persist(); }
async function build() {
  const prompts = mix.map(find).filter(Boolean), instructions = $('instructions').value.trim();
  if (!prompts.length && !instructions) { toast('Dodaj składnik lub wpisz własne wskazówki.'); return; }
  if ($('output').value.trim() && !(await confirmAction('Zastąpić tekst roboczy?', 'Nowa wersja zastąpi treść w polu wspólnego promptu. Skopiuj lub zapisz obecną wersję, jeśli chcesz ją zachować.', 'Zastąp tekst'))) return;
  let result;
  if ($('mixMode').value === 'brief') {
    result = 'Stwórz jeden spójny, gotowy do użycia prompt do generowania grafiki na podstawie poniższych materiałów. Połącz istotne elementy: temat, postać, kompozycję, styl, oświetlenie, kolory i atmosferę. Usuń powtórzenia. W razie sprzeczności priorytet mają moje wskazówki, następnie kolejność materiałów. Nie twórz kilku odrębnych scen, chyba że wyraźnie o to proszę. Zwróć wyłącznie gotowy prompt. Kody zaczynające się od / potraktuj jako etykiety — wykorzystaj ich opisy, nie zakładaj, że są poleceniami obsługiwanymi przez czat.\n\n' + prompts.map((p,i) => `MATERIAŁ ${i+1} — ${p.title}\n${p.prompt}${p.description ? '\nOpis: '+p.description : ''}`).join('\n\n') + (instructions ? '\n\nMOJE WSKAZÓWKI:\n'+instructions : '');
  } else {
    result = prompts.map(p => /^\/[\w-]+$/.test(p.prompt.trim()) && p.description ? p.description : p.prompt.trim()).join('\n\n') + (instructions ? (prompts.length ? '\n\n' : '')+instructions : '');
  }
  $('output').value = result; outputChanged(); toast('Wspólny prompt gotowy do edycji.');
}
function openEditor(p = null, text = '') {
  editing = p?.id || null; $('promptForm').reset(); $('editorTitle').textContent = p ? 'Edytuj prompt' : 'Nowy prompt';
  $('promptTitle').value = p?.title || ''; $('promptCategory').value = p?.category || ''; $('promptStyle').value = p?.style || ''; $('promptText').value = p?.prompt || text; $('promptTags').value = (p?.tags || []).join(', '); $('promptDescription').value = p?.description || '';
  $('editor').showModal();
}
async function deletePrompt(p) {
  if (!(await confirmAction('Usunąć własny prompt?', `„${p.title}” zostanie usunięty z tego urządzenia.`, 'Usuń prompt'))) return;
  own = own.filter(x => x.id !== p.id); favorites.delete(p.id); mix = mix.filter(id => id !== p.id); persist(); categories(); renderIngredients(); render(); toast('Prompt usunięty.');
}
$('promptForm').onsubmit = e => {
  e.preventDefault(); const title = $('promptTitle').value.trim(), prompt = $('promptText').value.trim(); if (!title || !prompt) { toast('Wpisz nazwę i treść promptu.'); return; }
  const previous = own.find(p => p.id === editing);
  const p = {id:editing || 'own-'+crypto.randomUUID(),title,prompt,category:$('promptCategory').value.trim() || 'Moje inspiracje',style:$('promptStyle').value.trim(),description:$('promptDescription').value.trim(),tags:$('promptTags').value.split(',').map(t => t.trim()).filter(Boolean),sources:'Własny prompt',created:previous?.created || Date.now()};
  const before = own; own = editing ? own.map(x => x.id === editing ? p : x) : [...own,p];
  if (!persist()) { own = before; return; }
  $('editor').close(); categories(); renderIngredients(); render(); toast('Prompt zapisany w „Moje prompty”.');
};
function openDetail(p) { selected = p; $('detailTitle').textContent = p.title; $('detailCategory').textContent = p.category; $('detailText').textContent = p.prompt; $('detailNote').textContent = p.description || ''; $('detailSource').textContent = 'Źródło: '+(p.sources || 'Własny prompt')+(/^\//.test(p.prompt) ? '\nKody /… to wpisy z Twojej biblioteki, a ich obsługa zależy od konfiguracji czatu. Przy łączeniu wykorzystaj także opis.' : ''); $('detail').showModal(); }
$('detailCopy').onclick = () => selected && copyText(selected.prompt); $('detailMix').onclick = () => { if (selected && !mix.includes(selected.id)) toggleMix(selected.id); $('detail').close(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).close());
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; page = 1; document.querySelectorAll('[data-view]').forEach(n => { n.classList.toggle('active',n === b); n.setAttribute('aria-current',n === b ? 'page' : 'false'); }); render(); });
['search','category','sort'].forEach(id => $(id).addEventListener(id === 'search' ? 'input' : 'change',() => { page = 1; render(); }));
$('resetFilters').onclick = () => { $('search').value = ''; $('category').value = ''; $('sort').value = 'source'; style = ''; page = 1; styleTabs(); render(); };
for (const [id,delta] of [['prev',-1],['next',1]]) $(id).onclick = () => { page += delta; render(); $('count').scrollIntoView({block:'center',behavior:'smooth'}); };
['openComposer','sideComposer','mobileMix'].forEach(id => $(id).onclick = openComposer);
$('newPrompt').onclick = () => openEditor(); $('build').onclick = build; $('copyOutput').onclick = () => copyText($('output').value);
$('saveOutput').onclick = () => { if (!$('output').value.trim()) return toast('Najpierw utwórz lub wpisz prompt.'); openEditor(null,$('output').value); };
$('clearMix').onclick = async () => { if (!mix.length) return; if (await confirmAction('Wyczyścić składniki?', 'Lista składników zostanie opróżniona. Tekst roboczy pozostanie w edytorze.', 'Wyczyść')) { mix = []; persist(); render(); renderIngredients(); } };
$('output').value = typeof saved.output === 'string' ? saved.output : ''; $('instructions').value = typeof saved.instructions === 'string' ? saved.instructions : ''; $('mixMode').value = saved.mode === 'brief' ? 'brief' : 'direct';
$('output').oninput = outputChanged; $('instructions').oninput = persist; $('mixMode').onchange = persist; $('charCount').textContent = `${$('output').value.length} znaków`;
document.body.classList.toggle('dark',Boolean(saved.theme ?? read('pracownia-prompty-theme',false)));
$('theme').onclick = () => { document.body.classList.toggle('dark'); persist(); };
document.addEventListener('keydown',e => { if (e.key === '/' && !document.querySelector('dialog[open]') && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) { e.preventDefault(); $('search').focus(); } });
const services = [['ChatGPT','https://chatgpt.com/'],['Gemini','https://gemini.google.com/'],['Midjourney','https://www.midjourney.com/'],['Firefly','https://firefly.adobe.com/'],['Ideogram','https://ideogram.ai/']];
services.forEach(([name,url]) => { const a = el('a','',name+' ↗'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; $('composerLinks').append(a); });
function download(name,data) { const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})); const a = el('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url),2000); }
$('export').onclick = () => { download('pracownia-kopia-'+new Date().toISOString().slice(0,10)+'.json',{app:'pracownia-promptow',version:1,own,favorites:[...favorites],mix,output:$('output').value,instructions:$('instructions').value,mode:$('mixMode').value}); toast('Wyeksportowano własne prompty, ulubione i mikser.'); };
$('import').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    if (file.size > 10000000) throw Error('Plik jest zbyt duży (maks. 10 MB).');
    const data = JSON.parse(await file.text());
    if (data.app !== 'pracownia-promptow' || data.version !== 1 || !Array.isArray(data.own) || data.own.length > 5000 || !data.own.every(validPrompt) || !Array.isArray(data.favorites) || !data.favorites.every(x => typeof x === 'string') || !Array.isArray(data.mix) || !data.mix.every(x => typeof x === 'string') || typeof data.output !== 'string' || typeof data.instructions !== 'string' || !['brief','direct'].includes(data.mode)) throw Error('Niepoprawny format kopii danych.');
    if (!(await confirmAction('Wczytać kopię danych?', `Dodasz lub zaktualizujesz ${data.own.length} własnych promptów. Ulubione zostaną połączone. Zawartość miksera i tekst roboczy zostaną zastąpione kopią.`, 'Wczytaj kopię'))) return;
    const before = {own,favorites,mix,output:$('output').value,instructions:$('instructions').value,mode:$('mixMode').value};
    own = [...new Map([...own,...data.own].map(p => [p.id,p])).values()]; const ids = new Set(all().map(p => p.id)); favorites = new Set([...favorites,...data.favorites].filter(id => ids.has(id))); mix = [...new Set(data.mix)].filter(id => ids.has(id)); $('output').value = data.output; $('instructions').value = data.instructions; $('mixMode').value = data.mode;
    if (!persist()) { own = before.own; favorites = before.favorites; mix = before.mix; $('output').value = before.output; $('instructions').value = before.instructions; $('mixMode').value = before.mode; return; }
    categories(); render(); renderIngredients(); outputChanged(); toast('Kopia danych wczytana.');
  } catch (error) { toast(error instanceof SyntaxError ? 'Plik nie jest poprawną kopią JSON.' : error.message); } finally { e.target.value = ''; }
};
window.addEventListener('beforeinstallprompt',e => { e.preventDefault(); deferredInstall = e; });
$('install').onclick = async () => { if (deferredInstall) { await deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; } else $('help').showModal(); };
window.addEventListener('appinstalled',() => { $('install').hidden = true; toast('Pracownia została zainstalowana.'); });
function connection() { $('connection').textContent = navigator.onLine ? '● Online' : '● Offline'; }
window.addEventListener('online',connection); window.addEventListener('offline',connection); connection();
async function init() {
  try {
    const response = await fetch('./prompts.json'); if (!response.ok) throw Error('HTTP '+response.status); base = await response.json();
    const ids = new Set(all().map(p => p.id)); mix = [...new Set(mix)].filter(id => ids.has(id)); categories(); styleTabs(); render();
  } catch (e) { $('loadError').hidden = false; $('count').textContent = 'Biblioteka niedostępna'; console.error('Nie udało się wczytać biblioteki',e); categories(); styleTabs(); render(); }
  if ('serviceWorker' in navigator && window.isSecureContext) {
    try { await navigator.serviceWorker.register('./sw.js'); await navigator.serviceWorker.ready; $('offlineStatus').textContent = 'Biblioteka jest gotowa do pracy offline.'; }
    catch(e) { $('offlineStatus').textContent = 'Tryb offline nie jest jeszcze gotowy. Odśwież stronę przy aktywnym połączeniu.'; console.error('Service worker',e); }
  } else $('offlineStatus').textContent = 'Uruchom aplikację przez HTTPS lub localhost, aby włączyć instalację i tryb offline.';
}
init();
