'use strict';

const STORAGE_KEY = 'volejbal-scout-v1';
const defaultState = {
  team: 'MOJE DRUŽSTVO', opponent: 'Soupeř', score: { us: 0, them: 0 }, set: 1,
  players: [
    {id:'p1', number:1, name:'Hráč 1', role:'Smečař'},
    {id:'p2', number:2, name:'Hráč 2', role:'Nahrávač'},
    {id:'p3', number:3, name:'Hráč 3', role:'Blokař'},
    {id:'p4', number:4, name:'Hráč 4', role:'Smečař'},
    {id:'p5', number:5, name:'Hráč 5', role:'Libero'},
    {id:'p6', number:6, name:'Hráč 6', role:'Univerzál'}
  ], lineup: ['p1','p2','p3','p4','p5','p6'], selectedPlayer:'p1', selectedAction:'Podání', selectedQuality:2,
  events: [], createdAt: new Date().toISOString()
};
let state = loadState();
let activeTab = 'domu';
let deferredInstallPrompt = null;
let toastTimer;

function loadState(){
  try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); if(saved && Array.isArray(saved.players) && Array.isArray(saved.events)) return {...structuredClone(defaultState),...saved}; }
  catch(err){ console.warn('Uložená data se nepodařila načíst.', err); }
  return structuredClone(defaultState);
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function esc(value){ return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function notify(message){ const el=document.getElementById('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2300); }
function playerById(id){ return state.players.find(p=>p.id===id) || state.players[0]; }
function labelQuality(action, q){
  const names = {
    'Podání':['Chyba','Snadné','Tlak','Eso'], 'Příjem':['Chyba','Mimo systém','Dobrý','Perfektní'],
    'Útok':['Chyba','Ubráněn','Bod','Vítězný'], 'Blok':['Chyba','Dotek','Zpomalení','Bod'],
    'Obrana':['Chyba','Udrženo','Přesná','Bodová']
  };
  return (names[action]||names.Podání)[q] || '—';
}
function qualityPoints(q){ return [0,1,2,3][q] || 0; }
function totals(){
  const result={total:state.events.length,success:0,byAction:{}};
  state.events.forEach(e=>{result.byAction[e.action]=(result.byAction[e.action]||0)+1; if(e.quality>=2)result.success++;});
  return result;
}
function setTab(tab){ activeTab=tab; document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  const titles={domu:'Přehled týmu',hriste:'Zápis na hřišti',hraci:'Soupiska hráčů',statistiky:'Výkon a statistiky'};
  document.getElementById('pageTitle').textContent=titles[tab]; render(); }
function headerDate(){document.getElementById('dateLabel').textContent=new Intl.DateTimeFormat('cs-CZ',{weekday:'long',day:'numeric',month:'long'}).format(new Date()).toUpperCase();}

function renderHome(){
  const t=totals(); const recent=state.events.slice(-5).reverse();
  return `<div class="grid">
    <div class="stack">
      <section class="card dark">
        <div class="card-head"><span class="mini-label">AKTUÁLNÍ UTKÁNÍ · SET ${state.set}</span><span class="tag" style="background:rgba(244,212,71,.16);color:#f4d447">LIVE ZÁPIS</span></div>
        <input class="team-name" id="teamName" value="${esc(state.team)}" aria-label="Název týmu" maxlength="28">
        <span class="match-title">proti <input id="opponentName" value="${esc(state.opponent)}" aria-label="Soupeř" maxlength="28" style="background:transparent;border:0;border-bottom:1px solid #465477;color:#fff;font:600 11px 'DM Sans';width:140px;padding:3px;outline:0"></span>
        <div class="scoreboard">
          <div class="score-side"><strong>${state.score.us}</strong><span>MY</span><div class="score-controls"><button data-score="us" data-delta="-1" aria-label="Odečíst bod">−</button><button class="plus" data-score="us" data-delta="1" aria-label="Přidat bod">＋</button></div></div>
          <div class="score-sep">VS</div>
          <div class="score-side"><strong>${state.score.them}</strong><span>SOUPEŘ</span><div class="score-controls"><button data-score="them" data-delta="-1" aria-label="Odečíst bod">−</button><button class="plus" data-score="them" data-delta="1" aria-label="Přidat bod">＋</button></div></div>
        </div>
        <div class="set-row"><span>ČÍSLO SETU</span><div class="set-picker"><button data-set="-1">−</button><b>${state.set}</b><button data-set="1">＋</button></div><button class="secondary-btn" id="resetScore" style="padding:7px 10px;font-size:9px">Vynulovat skóre</button></div>
      </section>
      <section class="card"><div class="card-head"><h2 class="card-title">Zápas v číslech</h2><span class="mini-label">CELKEM</span></div>
        <div class="metric-grid"><div class="metric"><strong>${t.total}</strong><span>Zápisů</span></div><div class="metric"><strong>${t.success}</strong><span>Úspěšné akce</span></div><div class="metric"><strong>${t.total?Math.round(t.success/t.total*100):0}%</strong><span>Úspěšnost</span></div></div>
        <div class="action-row" style="margin-top:15px"><button class="primary-btn" data-goto="hriste">＋ Zapsat činnost</button><button class="secondary-btn" data-goto="statistiky">Zobrazit statistiky</button></div>
      </section>
    </div>
    <div class="stack">
      <section class="card"><div class="card-head"><h2 class="card-title">Základní šestka</h2><span class="mini-label">NA HŘIŠTI</span></div>
        <div class="quick-list">${state.lineup.map((id,i)=>{const p=playerById(id);return `<div class="quick-item"><div class="quick-left"><div class="avatar-sm"></div><div><b>${esc(p.name)}</b><small>#${p.number} · ${esc(p.role)}</small></div></div><span class="tag">POZ. ${[4,3,2,5,6,1][i]}</span></div>`;}).join('')}</div>
        <button class="secondary-btn" data-goto="hriste" style="width:100%;margin-top:13px">Zobrazit hřiště</button>
      </section>
      <section class="card"><div class="card-head"><h2 class="card-title">Poslední zápisy</h2><span class="mini-label">AKTUÁLNÍ SET</span></div>
        ${recent.length?`<div class="log-list">${recent.map(logRow).join('')}</div>`:`<div class="empty">Zatím tu nejsou žádné záznamy.<br>Začni zápisem první herní činnosti.</div>`}
      </section>
      <section class="card"><div class="card-head"><h2 class="card-title">Záloha dat</h2><span class="mini-label">LOKÁLNĚ</span></div><p class="note">Záznamy se ukládají do tohoto zařízení. Pravidelně si stáhni zálohu, ať o statistiky nepřijdeš.</p><div class="action-row"><button class="secondary-btn" id="exportBtn">↓ Exportovat data</button><button class="secondary-btn" id="importBtn">↑ Importovat</button></div></section>
    </div>
  </div>`;
}
function logRow(e){const p=playerById(e.playerId);const d=new Date(e.time);return `<div class="log-row"><div class="log-icon">${({Podání:'↗',Příjem:'⌁',Útok:'↘',Blok:'▥',Obrana:'⌂'})[e.action]||'•'}</div><div><b>${esc(p.name)} · ${esc(e.action)}</b><small>${esc(labelQuality(e.action,e.quality))} · ${d.toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'})}</small></div><span class="log-value">${e.quality}/3</span></div>`;}
function renderCourt(){
  const pos=[4,3,2,5,6,1];
  const onCourt=state.lineup.slice(0,6);
  return `<div class="court-layout">
    <section class="court-card"><div class="court-top"><h2>Hrací plocha</h2><span>6 × 6 · ROTACE</span></div>
      <div class="court" role="group" aria-label="Volejbalové hřiště"> <div class="attack-line"></div><div class="attack-line bottom"></div><div class="center-line"></div><div class="net"></div>
      ${onCourt.map((id,i)=>{const p=playerById(id);return `<button class="player-token pos-${pos[i]} ${state.selectedPlayer===id?'selected':''}" data-select-player="${esc(id)}" title="${esc(p.name)} – pozice ${pos[i]}"><span class="person"><i class="head"></i><i class="body"></i><i class="arm left"></i><i class="arm right"></i><i class="legs"></i></span><b>#${p.number} ${esc(p.name.split(' ')[0])}</b></button>`;}).join('')}
      </div><p class="court-hint">Vyber hráče přímo na hřišti. Rozestavení je schematické – kliknutím na hráče ho nastavíš pro zápis.</p>
    </section>
    <section class="card control-card"><div class="card-head"><div><h3>Zapsat herní činnost</h3><span class="muted">Vyber hráče, akci a její výsledek.</span></div><span class="tag">SET ${state.set}</span></div>
      <label class="form-label">Hráč</label><div class="select-player">${onCourt.map(id=>{const p=playerById(id);return `<button class="${state.selectedPlayer===id?'active':''}" data-select-player="${esc(id)}">#${p.number} ${esc(p.name.split(' ')[0])}</button>`;}).join('')}</div>
      <label class="form-label">Herní činnost</label><div class="action-types">${['Podání','Příjem','Útok','Blok','Obrana'].map(a=>`<button class="${state.selectedAction===a?'active':''}" data-action="${a}">${({Podání:'↗',Příjem:'⌁',Útok:'↘',Blok:'▥',Obrana:'⌂'})[a]} &nbsp;${a}</button>`).join('')}</div>
      <label class="form-label">Hodnocení</label><div class="quality-row">${[0,1,2,3].map(q=>`<button class="${state.selectedQuality===q?'active':''}" data-quality="${q}"><strong>${q}</strong><small>${['CHYBA','SLABÉ','DOBRÉ','TOP'][q]}</small></button>`).join('')}</div>
      <button class="primary-btn full" id="saveEvent">＋ Uložit záznam</button>
      <p class="note" style="margin:10px 0 0">Hodnocení 0–3 je jednoduché trenérské skóre. Význam jednotlivých úrovní se zobrazí po výběru akce.</p>
    </section>
  </div>
  <section class="card" style="margin-top:18px"><div class="toolbar"><div><h2 class="card-title">Průběžný zápis</h2><span class="muted">Posledních 12 zaznamenaných činností</span></div><button class="danger-btn" id="clearEvents">Smazat zápisy</button></div>${state.events.length?`<div class="log-list">${state.events.slice(-12).reverse().map(logRow).join('')}</div>`:`<div class="empty">Zatím nebyla zaznamenána žádná činnost.</div>`}</section>`;
}
function renderPlayers(){
 return `<section class="card"><div class="toolbar"><div><h2 class="card-title">Soupiska týmu</h2><span class="muted">Uprav jména, čísla a posty hráčů.</span></div><button class="primary-btn" id="addPlayer">＋ Přidat hráče</button></div>
 <div class="player-list">${state.players.map(p=>`<div class="player-row"><div class="number-badge">${p.number}</div><div><input data-player-name="${p.id}" value="${esc(p.name)}" aria-label="Jméno hráče"></div><select data-player-role="${p.id}" aria-label="Post hráče">${['Nahrávač','Smečař','Blokař','Univerzál','Libero','Kapitán'].map(role=>`<option ${p.role===role?'selected':''}>${role}</option>`).join('')}</select><button class="remove-btn" data-remove-player="${p.id}" title="Odebrat hráče" aria-label="Odebrat hráče">×</button></div>`).join('')}</div>
 <div class="install-help">Základní šestka na hřišti používá prvních šest hráčů v pořadí níže. V další verzi můžeme doplnit střídání, rotace a více sestav.</div>
 </section>`;
}
function renderStats(){
 const actions=['Podání','Příjem','Útok','Blok','Obrana'];
 const rows=state.players.map(p=>{const events=state.events.filter(e=>e.playerId===p.id);const success=events.filter(e=>e.quality>=2).length;const avg=events.length?(events.reduce((a,e)=>a+e.quality,0)/events.length).toFixed(1):'—';return {p,events,success,avg};}).filter(r=>r.events.length).sort((a,b)=>b.events.length-a.events.length);
 const byAction=actions.map(a=>({a,count:state.events.filter(e=>e.action===a).length,success:state.events.filter(e=>e.action===a&&e.quality>=2).length}));
 return `<div class="stack">
   <section class="card"><div class="card-head"><div><h2 class="card-title">Individuální výkon</h2><span class="muted">Počet zápisů a průměrné hodnocení hráčů.</span></div><span class="tag">${state.events.length} ZÁPISŮ</span></div>
   ${rows.length?`<div style="overflow-x:auto"><table class="stats-table"><thead><tr><th>Hráč</th><th>Akce</th><th>Úspěšné</th><th>Průměr</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>#${r.p.number} ${esc(r.p.name)}</b></td><td>${r.events.length}</td><td>${r.success}</td><td><span class="stat-chip">${r.avg}/3</span></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">Statistiky se zobrazí po prvních zápisech.</div>`}
   </section>
   <section class="card"><div class="card-head"><h2 class="card-title">Přehled herních činností</h2><span class="mini-label">CELÝ ZÁPAS</span></div>
    ${byAction.map(x=>`<div style="display:grid;grid-template-columns:75px 1fr 60px;align-items:center;gap:10px;margin:14px 0"><b style="font-size:11px">${x.a}</b><div class="bar-track"><div class="bar-fill" style="width:${state.events.length?x.count/state.events.length*100:0}%"></div></div><span style="font-size:10px;text-align:right;color:var(--muted)">${x.success}/${x.count}</span></div>`).join('')}
    <p class="note">U každé činnosti se vpravo zobrazuje počet úspěšných zápisů (hodnocení 2–3) z celkového počtu.</p>
   </section>
   <section class="card"><div class="toolbar"><div><h2 class="card-title">Historie záznamů</h2><span class="muted">Všechny události aktuálně uložené v zařízení.</span></div><button class="secondary-btn" id="exportBtn">↓ Export dat</button></div>${state.events.length?`<div class="log-list">${state.events.slice().reverse().map(logRow).join('')}</div>`:`<div class="empty">Historie je zatím prázdná.</div>`}</section>
 </div>`;
}
function render(){const view=document.getElementById('view');view.innerHTML=({domu:renderHome,hriste:renderCourt,hraci:renderPlayers,statistiky:renderStats})[activeTab]();}

// Delegované události umožňují bezpečně překreslovat obsah jednotlivých obrazovek.
document.addEventListener('click',e=>{
 const tab=e.target.closest('[data-tab]'); if(tab){setTab(tab.dataset.tab);return;}
 const goto=e.target.closest('[data-goto]'); if(goto){setTab(goto.dataset.goto);return;}
 const score=e.target.closest('[data-score]'); if(score){const k=score.dataset.score;state.score[k]=Math.max(0,state.score[k]+Number(score.dataset.delta));save();render();return;}
 const set=e.target.closest('[data-set]');if(set){state.set=Math.max(1,Math.min(5,state.set+Number(set.dataset.set)));save();render();return;}
 const selectPlayer=e.target.closest('[data-select-player]');if(selectPlayer){state.selectedPlayer=selectPlayer.dataset.selectPlayer;render();return;}
 const action=e.target.closest('[data-action]');if(action){state.selectedAction=action.dataset.action;render();return;}
 const quality=e.target.closest('[data-quality]');if(quality){state.selectedQuality=Number(quality.dataset.quality);render();return;}
 const remove=e.target.closest('[data-remove-player]');if(remove){if(state.players.length<=1){notify('V týmu musí zůstat alespoň jeden hráč.');return;}const id=remove.dataset.removePlayer;state.players=state.players.filter(p=>p.id!==id);state.lineup=state.lineup.filter(x=>x!==id);if(state.selectedPlayer===id)state.selectedPlayer=state.players[0].id;save();render();notify('Hráč odebrán.');return;}
 if(e.target.closest('#saveEvent')){if(!state.selectedPlayer){notify('Nejdřív přidej hráče.');return;}state.events.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),playerId:state.selectedPlayer,action:state.selectedAction,quality:state.selectedQuality,time:new Date().toISOString(),set:state.set});save();render();notify('Záznam uložen.');return;}
 if(e.target.closest('#resetScore')){if(confirm('Opravdu vynulovat skóre tohoto setu?')){state.score={us:0,them:0};save();render();}return;}
 if(e.target.closest('#addPlayer')){if(state.players.length>=20){notify('Soupiska může mít nejvýše 20 hráčů.');return;}const n=Math.max(0,...state.players.map(p=>Number(p.number)||0))+1;const p={id:'p'+Date.now(),number:n,name:'Nový hráč',role:'Smečař'};state.players.push(p);if(state.lineup.length<6)state.lineup.push(p.id);state.selectedPlayer=p.id;save();render();notify('Hráč přidán.');return;}
 if(e.target.closest('#clearEvents')){if(confirm('Smazat všechny zaznamenané činnosti? Tuto akci nelze vrátit.')){state.events=[];save();render();notify('Zápisy byly smazány.');}return;}
 if(e.target.closest('#exportBtn')){exportData();return;}
 if(e.target.closest('#importBtn')){document.getElementById('importFile').click();return;}
});
document.addEventListener('change',e=>{
 if(e.target.id==='teamName'){state.team=e.target.value.trim()||'MOJE DRUŽSTVO';save();}
 if(e.target.id==='opponentName'){state.opponent=e.target.value.trim()||'Soupeř';save();}
 if(e.target.matches('[data-player-role]')){const p=playerById(e.target.dataset.playerRole);if(p){p.role=e.target.value;save();}}
 if(e.target.id==='importFile' && e.target.files[0]) importData(e.target.files[0]);
});
document.addEventListener('input',e=>{if(e.target.matches('[data-player-name]')){const p=playerById(e.target.dataset.playerName);if(p){p.name=e.target.value;save();}}});
function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='volejbal-scout-zaloha-'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(url);notify('Záloha byla připravena ke stažení.');}
async function importData(file){try{const data=JSON.parse(await file.text());if(!Array.isArray(data.players)||!Array.isArray(data.events)||!data.score)throw new Error('Neplatný formát');state={...structuredClone(defaultState),...data};state.players=state.players.slice(0,20);state.lineup=(Array.isArray(data.lineup)?data.lineup:state.players.map(p=>p.id)).filter(id=>state.players.some(p=>p.id===id)).slice(0,6);if(!state.selectedPlayer||!state.players.some(p=>p.id===state.selectedPlayer))state.selectedPlayer=state.players[0]?.id;save();render();notify('Data byla úspěšně importována.');}catch(err){console.error(err);notify('Soubor se nepodařilo načíst. Zkontroluj zálohu.');}finally{document.getElementById('importFile').value='';}}

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;const btn=document.getElementById('installBtn');btn.hidden=false;});
document.getElementById('installBtn').addEventListener('click',async()=>{if(!deferredInstallPrompt){notify('V menu prohlížeče vyber „Přidat na plochu“.');return;}deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;document.getElementById('installBtn').hidden=true;});
function updateConnection(){const el=document.getElementById('connectionStatus');const online=navigator.onLine;el.classList.toggle('offline',!online);el.innerHTML=`<i></i> ${online?'ONLINE':'OFFLINE'}`;}
window.addEventListener('online',updateConnection);window.addEventListener('offline',updateConnection);
if('serviceWorker' in navigator && location.protocol.startsWith('http')){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline režim se nepodařilo zapnout:',err)));}
headerDate();updateConnection();render();
