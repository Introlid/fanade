/* SIPADES — Map Engine (Google Earth-style drawing) */
const MapEngine = (() => {
  let _map=null, _fg=null;
  let _mode='nav';

  // Draw state
  let _pts=[], _dots=[], _preview=null, _guideLine=null;

  // Edit state
  let _editId=null, _ghost=null, _handles=[];

  /* ── Init ────────────────────────────────── */
  function init() {
    const cfg=Config.get();
    _map=L.map('map',{zoomControl:false,doubleClickZoom:false,maxZoom:21}).setView([cfg.lat,cfg.lng],cfg.zoom);

    // Layers
    const esri=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{attribution:'© Esri',maxNativeZoom:19,maxZoom:21});
    const esriLbl=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{attribution:'',maxNativeZoom:19,maxZoom:21,opacity:.7});
    const gSat=L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',{attribution:'© Google',maxNativeZoom:20,maxZoom:21,subdomains:['mt0','mt1','mt2','mt3']});
    const gHyb=L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',{attribution:'© Google',maxNativeZoom:20,maxZoom:21,subdomains:['mt0','mt1','mt2','mt3']});
    const osm=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OSM',maxZoom:19});

    L.layerGroup([esri,esriLbl]).addTo(_map);
    L.control.layers({'Satelit Esri + Label':L.layerGroup([esri,esriLbl]),'Satelit Esri':esri,'Google Satelit':gSat,'Google Hybrid':gHyb,'Peta Jalan':osm},{},{position:'bottomright',collapsed:true}).addTo(_map);
    _map.on('baselayerchange',e=>{ const el=document.getElementById('layer-badge'); if(el) el.textContent=e.name; });
    _map.on('zoomend',()=>{ const el=document.getElementById('zoom-val'); if(el) el.textContent=_map.getZoom(); });

    _fg=L.featureGroup().addTo(_map);

    // Events
    _map.on('click', _onClick);
    _map.on('dblclick', _onDblClick);
    _map.on('mousemove', _onMouseMove);

    // Keyboard
    document.addEventListener('keydown', e=>{
      if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
      if (e.key==='Escape') { cancelDraw(); _exitEdit(); setTool('nav'); }
      if (e.key.toLowerCase()==='z' && _mode==='draw') undoPoint();
      if (e.key.toLowerCase()==='n') setTool('nav');
      if (e.key.toLowerCase()==='d') setTool('draw');
      if (e.key.toLowerCase()==='e') setTool('edit');
      if (e.key==='Enter' && _mode==='draw' && _pts.length>=3) _finishDraw();
    });

    // Load saved parcels
    Parcels.init().forEach(p=>{
      const l=L.polygon(p.coords, Parcels.styleFor(p.status)).addTo(_fg);
      Parcels.setLayer(p.id, l);
      Parcels.bindTip(p);
      _attachClick(l, p.id);
    });
  }

  /* ── Tool ──────────────────────────────────── */
  function setTool(t) {
    if (_mode==='draw') cancelDraw();
    if (_mode==='edit') _exitEdit();
    _mode=t;

    ['nav','draw','edit'].forEach(id=>{
      document.getElementById('tool-'+id)?.classList.toggle('active',id===t);
    });

    const dc=document.getElementById('draw-controls');
    if (dc) dc.classList.toggle('hidden', t!=='draw');

    const hint=document.getElementById('map-hint');
    const hud=document.getElementById('area-hud');

    if (t==='draw') {
      if (hint) hint.textContent='Klik peta untuk titik · Enter/klik dua kali selesai · Z undo · Esc batal';
      _map.getContainer().style.cursor='crosshair';
    } else if (t==='edit') {
      if (hint) hint.textContent='Klik bidang untuk pilih · Seret titik sudut untuk edit bentuk · Esc selesai';
      _map.getContainer().style.cursor='pointer';
    } else {
      if (hint) hint.textContent='Klik bidang untuk buka data · Gunakan mode Gambar untuk digitasi baru';
      _map.getContainer().style.cursor='';
    }
    if (hud && t!=='draw') hud.classList.add('hidden');
  }

  /* ── Draw ──────────────────────────────────── */
  function _onClick(e) {
    if (_mode!=='draw') return;
    const pt=[e.latlng.lat,e.latlng.lng];
    _pts.push(pt);
    _drawDot(e.latlng);
    _refreshPreview();
    _updateHUD();
    _el('pts-count').textContent=_pts.length;
    document.getElementById('area-hud')?.classList.remove('hidden');
  }

  function _onDblClick(e) {
    if (_mode!=='draw') return;
    if (_pts.length<3) { UI.toast('Minimal 3 titik','error'); return; }
    _finishDraw();
  }

  // Guide line follows cursor
  function _onMouseMove(e) {
    if (_mode!=='draw'||!_pts.length) return;
    if (_guideLine) _guideLine.remove();
    const last=_pts[_pts.length-1];
    _guideLine=L.polyline([[last[0],last[1]],[e.latlng.lat,e.latlng.lng]],{
      color:'#1a72ff',weight:1.5,dashArray:'4,4',opacity:.7
    }).addTo(_map);
  }

  function _drawDot(ll) {
    const m=L.circleMarker(ll,{
      radius:5,color:'#1a72ff',fillColor:'#fff',
      fillOpacity:1,weight:2.5,zIndexOffset:300
    }).addTo(_map);
    _dots.push(m);
  }

  function _refreshPreview() {
    if (_preview) { _preview.remove(); _preview=null; }
    if (_pts.length<2) return;
    _preview=L.polygon(_pts,{
      color:'#1a72ff',weight:2,dashArray:'6,4',
      fillOpacity:.1,fillColor:'#1a72ff'
    }).addTo(_map);
  }

  function undoPoint() {
    if (!_pts.length) return;
    _pts.pop();
    const d=_dots.pop(); if(d) d.remove();
    _refreshPreview();
    _el('pts-count').textContent=_pts.length;
    if (_pts.length>=2) _updateHUD();
    else document.getElementById('area-hud')?.classList.add('hidden');
  }

  function cancelDraw() {
    _pts=[];
    _dots.forEach(d=>d.remove()); _dots=[];
    if (_preview) { _preview.remove(); _preview=null; }
    if (_guideLine) { _guideLine.remove(); _guideLine=null; }
    document.getElementById('area-hud')?.classList.add('hidden');
    _el('pts-count').textContent=0;
  }

  function _finishDraw() {
    if (_preview) { _preview.remove(); _preview=null; }
    if (_guideLine) { _guideLine.remove(); _guideLine=null; }
    _dots.forEach(d=>d.remove()); _dots=[];

    const coords=_pts.slice(); _pts=[];
    _el('pts-count').textContent=0;

    const a=Geo.area(coords), p=Geo.perimeter(coords);
    Parcels.setPending(coords);
    Parcels.setEditId(null);

    // Populate form
    _el('f-nop').value='';
    _el('f-subj').value='';
    _el('f-bumi').value=Math.round(a);
    _el('f-bang').value='';
    _el('f-alamat').value='';
    _el('f-nik').value='';
    _el('f-kelas').value='';
    _el('f-catatan').value='';
    document.querySelectorAll('input[name="f-status"]').forEach(r=>{ r.checked=r.value==='Terdaftar'; });

    _el('fas-val').textContent=Geo.fmtArea(a);
    _el('fas-perim').textContent='Keliling '+Geo.fmtDist(p);

    _el('form-empty').classList.add('hidden');
    _el('form-content').classList.remove('hidden');
    _el('form-del').classList.add('hidden');

    MapEngine.showPanelTab('form');
    setTool('nav');
    document.getElementById('area-hud')?.classList.add('hidden');
  }

  /* ── Edit ──────────────────────────────────── */
  function enterEdit(id) {
    _exitEdit();
    const p=Parcels.getById(id); if(!p||!p.layer) return;
    _editId=id; _mode='edit';
    ['nav','draw','edit'].forEach(b=>document.getElementById('tool-'+b)?.classList.toggle('active',b==='edit'));
    _map.getContainer().style.cursor='pointer';
    p.layer.setStyle({opacity:.3,fillOpacity:.06});

    _ghost=L.polygon(p.coords.map(c=>[c[0],c[1]]),{
      color:'#1a72ff',weight:2,dashArray:'4,3',fillOpacity:.12
    }).addTo(_map);

    _buildHandles(p);
    _updateHUD(p.coords);
    document.getElementById('area-hud')?.classList.remove('hidden');
  }

  function _buildHandles(p) {
    _handles.forEach(h=>h.remove()); _handles=[];
    const lls=_ghost.getLatLngs()[0];
    lls.forEach((ll,i)=>{
      const h=L.circleMarker(ll,{
        radius:7,color:'#1a72ff',fillColor:'#fff',
        fillOpacity:1,weight:2.5,zIndexOffset:700
      }).addTo(_map);

      let drag=false;
      h.on('mousedown',ev=>{ drag=true; _map.dragging.disable(); L.DomEvent.stopPropagation(ev); });
      _map.on('mousemove',ev=>{
        if (!drag) return;
        const cur=_ghost.getLatLngs()[0];
        cur[i]=ev.latlng; _ghost.setLatLngs([cur]); h.setLatLng(ev.latlng);
        const pts=cur.map(l=>[l.lat,l.lng]);
        _updateHUD(pts);
      });
      _map.on('mouseup',ev=>{
        if (!drag) return;
        drag=false; _map.dragging.enable();
        const pts=_ghost.getLatLngs()[0].map(l=>[l.lat,l.lng]);
        Parcels.updateCoords(_editId,pts);
        p.layer.setLatLngs(pts);
        Parcels.bindTip(p);
        // Sync form
        const a=Geo.area(pts);
        _el('f-bumi').value=Math.round(a);
        _el('fas-val').textContent=Geo.fmtArea(a);
        _el('fas-perim').textContent='Keliling '+Geo.fmtDist(Geo.perimeter(pts));
        UI.refresh();
      });
      _handles.push(h);
    });
  }

  function _exitEdit() {
    if (_ghost) { _ghost.remove(); _ghost=null; }
    _handles.forEach(h=>h.remove()); _handles=[];
    if (_editId!==null) {
      const p=Parcels.getById(_editId);
      if (p?.layer) p.layer.setStyle({opacity:1,fillOpacity:.2});
    }
    _editId=null;
    document.getElementById('area-hud')?.classList.add('hidden');
  }

  /* ── HUD ─────────────────────────────────── */
  function _updateHUD(pts) {
    const p2=pts||_pts;
    const a=Geo.area(p2), pr=Geo.perimeter(p2);
    _el('hud-area').textContent=Geo.fmtArea(a);
    _el('hud-perim').textContent='Keliling '+Geo.fmtDist(pr);
  }

  /* ── Layer helpers ──────────────────────── */
  function addPolygon(coords,style,id) {
    const l=L.polygon(coords,style).addTo(_fg);
    _attachClick(l,id);
    return l;
  }

  function removePoly(l) { _fg.removeLayer(l); }

  function _attachClick(l,id) {
    l.on('click',()=>{
      if (_mode==='edit') { enterEdit(id); _openForm(id); }
      else _openForm(id);
    });
  }

  function _openForm(id) {
    const p=Parcels.getById(id); if(!p) return;
    Parcels.setEditId(id);
    _el('f-nop').value=p.nop||'';
    _el('f-subj').value=p.subjek||'';
    _el('f-bumi').value=p.bumi||0;
    _el('f-bang').value=p.bang||0;
    _el('f-alamat').value=p.alamat||'';
    _el('f-nik').value=p.nik||'';
    _el('f-kelas').value=p.kelas||'';
    _el('f-catatan').value=p.catatan||'';
    document.querySelectorAll('input[name="f-status"]').forEach(r=>{ r.checked=r.value===(p.status||'Terdaftar'); });
    _el('fas-val').textContent=Geo.fmtArea(p.bumi||0);
    _el('fas-perim').textContent='Keliling '+Geo.fmtDist(Geo.perimeter(p.coords));
    _el('form-empty').classList.add('hidden');
    _el('form-content').classList.remove('hidden');
    _el('form-del').classList.remove('hidden');
    document.querySelectorAll('.pcard').forEach(e=>e.classList.remove('sel'));
    document.getElementById('pc-'+id)?.classList.add('sel');
    MapEngine.showPanelTab('form');
    _map.fitBounds(p.layer.getBounds(),{padding:[50,50],maxZoom:21});
  }

  /* ── Panel tabs ────────────────────────── */
  function showPanelTab(t) {
    ['list','form'].forEach(id=>{
      document.getElementById('ptab-'+id)?.classList.toggle('active',id===t);
      document.getElementById('panel-'+id)?.classList.toggle('active',id===t);
    });
  }

  /* ── Map controls ──────────────────────── */
  function zoom(d) { _map.setZoom(_map.getZoom()+d); }
  function goHome() { const c=Config.get(); _map.setView([c.lat,c.lng],c.zoom); }
  function fitAll() { const l=_fg.getLayers(); if(l.length) _map.fitBounds(_fg.getBounds(),{padding:[30,30]}); }
  function getMap() { return _map; }
  function getFg()  { return _fg; }

  function _el(id) { return document.getElementById(id)||{}; }

  return { init,setTool,undoPoint,cancelDraw,enterEdit,addPolygon,removePoly,showPanelTab,zoom,goHome,fitAll,getMap,getFg };
})();

// Alias for HTML onclick compatibility
const Map = MapEngine;
