/* SIPADES — Parcels */
const Parcels = (() => {
  const KEY = 'sipades_parcels';
  let _list = [];
  let _editId = null;
  let _pending = null; // coords pending save

  function _load() {
    try { const r=localStorage.getItem(KEY); return r?JSON.parse(r):[]; } catch{return[];}
  }
  function _persist() {
    localStorage.setItem(KEY, JSON.stringify(_list.map(({layer,...r})=>r)));
  }

  function init() {
    _load().forEach(p => { p.layer=null; _list.push(p); });
    return _list;
  }

  function getAll()    { return _list; }
  function getById(id) { return _list.find(p=>p.id===id)||null; }
  function getEditId() { return _editId; }
  function setEditId(id){ _editId=id; }
  function getPending(){ return _pending; }
  function setPending(c){ _pending=c; }
  function setLayer(id,l){ const p=getById(id); if(p) p.layer=l; }

  function updateCoords(id, coords) {
    const p=getById(id); if(!p) return;
    p.coords=coords;
    p.bumi=Math.round(Geo.area(coords));
    _persist();
  }

  function colorFor(status) {
    return { 'Terdaftar':'#1a72ff', 'Belum Terdaftar':'#e07d0a', 'Sengketa':'#d93535' }[status]||'#1a72ff';
  }
  function styleFor(status) {
    return { color:colorFor(status), weight:2, fillOpacity:0.2, fillColor:colorFor(status) };
  }

  function bindTip(p) {
    if (!p.layer) return;
    p.layer.bindTooltip(
      `<b style="font-family:'JetBrains Mono',monospace;font-size:11px">${p.nop||'—'}</b><br>${p.subjek||''}<br><span style="color:#1a72ff;font-family:'JetBrains Mono',monospace">${Math.round(p.bumi||0).toLocaleString('id-ID')} m²</span>`,
      {sticky:true}
    );
  }

  function save() {
    const nop    = document.getElementById('f-nop').value.trim();
    const subj   = document.getElementById('f-subj').value.trim();
    const bumi   = parseFloat(document.getElementById('f-bumi').value)||0;
    const bang   = parseFloat(document.getElementById('f-bang').value)||0;
    const alamat = document.getElementById('f-alamat').value.trim();
    const nik    = document.getElementById('f-nik').value.trim();
    const kelas  = document.getElementById('f-kelas').value;
    const status = document.querySelector('input[name="f-status"]:checked')?.value||'Terdaftar';
    const catatan= document.getElementById('f-catatan').value.trim();

    if (!nop)  { UI.toast('NOP wajib diisi','error'); return; }
    if (!subj) { UI.toast('Nama subjek pajak wajib diisi','error'); return; }

    if (_editId!==null) {
      const p=getById(_editId);
      if (p) {
        Object.assign(p,{nop,subjek:subj,bumi,bang,alamat,nik,kelas,status,catatan});
        if (p.layer) { p.layer.setStyle(styleFor(status)); bindTip(p); }
      }
      _editId=null;
    } else {
      if (!_pending) { UI.toast('Gambar bidang di peta terlebih dahulu','error'); return; }
      const id=Date.now()+Math.random();
      const layer=MapEngine.addPolygon(_pending, styleFor(status), id);
      const p={id,nop,subjek:subj,bumi,bang,alamat,nik,kelas,status,catatan,coords:_pending,layer};
      bindTip(p);
      _list.push(p);
      _pending=null;
    }

    _persist();
    UI.closeForm();
    UI.refresh();
    UI.toast('Data berhasil disimpan','success');
  }

  function deleteCurrent() {
    if (_editId===null) return;
    if (!confirm('Yakin ingin menghapus bidang ini?')) return;
    const p=getById(_editId);
    if (p?.layer) MapEngine.removePoly(p.layer);
    _list=_list.filter(x=>x.id!==_editId);
    _editId=null;
    _persist();
    UI.closeForm();
    UI.refresh();
    UI.toast('Bidang tanah dihapus');
  }

  function stats() {
    const total=_list.length;
    const bumi=_list.reduce((s,p)=>s+(p.bumi||0),0);
    const bang=_list.reduce((s,p)=>s+(p.bang||0),0);
    const reg=_list.filter(p=>p.status==='Terdaftar').length;
    const unreg=_list.filter(p=>p.status==='Belum Terdaftar').length;
    const sengketa=_list.filter(p=>p.status==='Sengketa').length;
    return {total,bumi,bang,reg,unreg,sengketa};
  }

  function kelasDist() {
    const m={};
    _list.forEach(p=>{ const k=p.kelas||'(Tidak Diisi)'; m[k]=(m[k]||0)+1; });
    return m;
  }

  return { init,getAll,getById,getEditId,setEditId,getPending,setPending,setLayer,
           updateCoords,colorFor,styleFor,bindTip,save,deleteCurrent,stats,kelasDist };
})();
