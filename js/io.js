/* SIPADES — IO */
const IO = (() => {
  function exportJSON() {
    const all=Parcels.getAll();
    if (!all.length) { UI.toast('Belum ada data','error'); return; }
    const cfg=Config.get();
    const geo={type:'FeatureCollection',name:`SIPADES_${cfg.desa}`,features:all.map(p=>({
      type:'Feature',
      geometry:{type:'Polygon',coordinates:[p.coords.map(c=>[c[1],c[0]])]},
      properties:{nop:p.nop,subjek:p.subjek,luas_bumi:Math.round(p.bumi||0),luas_bangunan:Math.round(p.bang||0),alamat:p.alamat,nik:p.nik,kelas:p.kelas,status:p.status,catatan:p.catatan}
    }))};
    _dl(new Blob([JSON.stringify(geo,null,2)],{type:'application/json'}),`sipades_${cfg.desa.toLowerCase()}_${_ts()}.geojson`);
    UI.toast(`Export ${all.length} bidang ke GeoJSON`,'success');
  }

  function exportCSV() {
    const all=Parcels.getAll();
    if (!all.length) { UI.toast('Belum ada data','error'); return; }
    const cfg=Config.get();
    const h=['NOP','Nama Pemilik','Kelas','Luas Bumi (m2)','Luas Bangunan (m2)','Alamat','NIK','Status','Catatan','Lat Centroid','Lng Centroid'];
    const rows=all.map(p=>{
      const ct=_centroid(p.coords);
      return [p.nop,p.subjek,p.kelas,Math.round(p.bumi||0),Math.round(p.bang||0),p.alamat,p.nik,p.status,p.catatan,ct[0].toFixed(8),ct[1].toFixed(8)]
        .map(v=>`"${String(v||'').replace(/"/g,'""')}"`).join(',');
    });
    _dl(new Blob(['\ufeff'+[h.join(','),...rows].join('\n')],{type:'text/csv;charset=utf-8'})  ,`sipades_${cfg.desa.toLowerCase()}_${_ts()}.csv`);
    UI.toast(`Export ${all.length} baris ke CSV`,'success');
  }

  function importJSON(e) {
    const f=e.target.files[0]; if(!f) return;
    const r=new FileReader();
    r.onload=ev=>{
      try {
        const geo=JSON.parse(ev.target.result);
        if (geo.type!=='FeatureCollection') throw new Error();
        let cnt=0;
        geo.features.forEach(ft=>{
          if (ft.geometry.type!=='Polygon') return;
          const coords=ft.geometry.coordinates[0].map(c=>[c[1],c[0]]);
          const pr=ft.properties||{};
          const status=pr.status||'Terdaftar';
          const id=Date.now()+Math.random();
          const layer=MapEngine.addPolygon(coords,Parcels.styleFor(status),id);
          const p={id,nop:pr.nop||'',subjek:pr.subjek||'',bumi:pr.luas_bumi||Math.round(Geo.area(coords)),bang:pr.luas_bangunan||0,alamat:pr.alamat||'',nik:pr.nik||'',kelas:pr.kelas||'',status,catatan:pr.catatan||'',coords,layer};
          Parcels.getAll().push(p);
          Parcels.bindTip(p);
          cnt++;
        });
        if (cnt>0) { MapEngine.fitAll(); UI.refresh(); UI.toast(`Import ${cnt} bidang`,'success'); }
        else UI.toast('Tidak ada Polygon ditemukan','error');
      } catch { UI.toast('Format file tidak valid','error'); }
      e.target.value='';
    };
    r.readAsText(f);
  }

  function _dl(blob,name) {
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.href=url; a.download=name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  function _ts() { const d=new Date(); return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`; }
  function _centroid(c) { return [c.reduce((s,p)=>s+p[0],0)/c.length, c.reduce((s,p)=>s+p[1],0)/c.length]; }

  return { exportJSON,exportCSV,importJSON };
})();
