/* SIPADES — App */
const App = (() => {
  let _current='dashboard';
  let _mapInited=false;

  function navigate(page) {
    _current=page;

    // Pages
    ['dashboard','peta','data','rekap'].forEach(id=>{
      document.getElementById('page-'+id)?.classList.toggle('active',id===page);
    });
    // Nav items
    document.querySelectorAll('.sn-item[data-page]').forEach(el=>{
      el.classList.toggle('active',el.dataset.page===page);
    });

    // Init map only once and only when needed
    if (page==='peta' && !_mapInited) {
      _mapInited=true;
      setTimeout(()=>{
        MapEngine.init();
        MapEngine.getMap().invalidateSize();
        UI.renderList();
        UI.updateStats();
      },30);
    } else if (page==='peta') {
      setTimeout(()=>MapEngine.getMap()?.invalidateSize(),30);
    }

    if (page==='data')  UI.renderDataTable();
    if (page==='rekap') UI.updateRekap();
    if (page==='dashboard') UI.updateDashboard();
  }

  function openSettings() {
    const cfg=Config.get();
    const set=(id,v)=>{ const el=document.getElementById(id); if(el) el.value=v; };
    set('set-desa',cfg.desa); set('set-kec',cfg.kec); set('set-kab',cfg.kab);
    set('set-lat',cfg.lat);   set('set-lng',cfg.lng); set('set-zoom',cfg.zoom);
    document.getElementById('settings-modal')?.classList.remove('hidden');
  }

  function closeSettings() {
    document.getElementById('settings-modal')?.classList.add('hidden');
  }

  function saveSettings() {
    const g=(id)=>document.getElementById(id)?.value;
    const cfg={
      desa: g('set-desa').trim()||Config.DEFAULT.desa,
      kec:  g('set-kec').trim()||Config.DEFAULT.kec,
      kab:  g('set-kab').trim()||Config.DEFAULT.kab,
      lat:  parseFloat(g('set-lat'))||Config.DEFAULT.lat,
      lng:  parseFloat(g('set-lng'))||Config.DEFAULT.lng,
      zoom: parseInt(g('set-zoom'))||Config.DEFAULT.zoom,
    };
    Config.save(cfg);

    // Update labels
    document.getElementById('sn-desa').textContent='Desa '+cfg.desa;
    document.getElementById('loc-text')?.setAttribute&&null;

    // Move map if open
    if (_mapInited) MapEngine.getMap()?.setView([cfg.lat,cfg.lng],cfg.zoom);

    closeSettings();
    UI.updateDashboard();
    UI.updateRekap();
    UI.toast('Pengaturan disimpan','success');
  }

  return { navigate, openSettings, closeSettings, saveSettings };
})();

/* ── Bootstrap ──────────────────────── */
document.addEventListener('DOMContentLoaded', ()=>{
  // Apply config to UI
  const cfg=Config.get();
  const sn=document.getElementById('sn-desa');
  if (sn) sn.textContent='Desa '+cfg.desa;

  // Init data (without map)
  Parcels.init();
  UI.updateDashboard();
  UI.updateStats();

  // Start on dashboard
  App.navigate('dashboard');

  // Keyboard shortcuts (global)
  document.addEventListener('keydown',e=>{
    if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
    if (e.key==='1') App.navigate('dashboard');
    if (e.key==='2') App.navigate('peta');
    if (e.key==='3') App.navigate('data');
    if (e.key==='4') App.navigate('rekap');
  });

  console.log('%cSIPADES v2.0%c\n1=Dashboard 2=Peta 3=Data 4=Rekap\nPeta: N=Nav D=Draw E=Edit Z=Undo Enter/DblClick=Finish',
    'font-weight:700;color:#1a72ff','color:#666');
});
