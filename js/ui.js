/* SIPADES — UI Controller */
const UI = (() => {
  let _toastTimer=null;

  /* ── Toast ──────────────────────────────── */
  function toast(msg,type='') {
    const el=document.getElementById('toast'); if(!el) return;
    el.textContent=msg;
    el.className='toast'+(type?' '+type:'');
    el.classList.remove('hidden');
    clearTimeout(_toastTimer);
    _toastTimer=setTimeout(()=>el.classList.add('hidden'),2800);
  }

  /* ── Refresh all ──────────────────────── */
  function refresh() {
    renderList();
    updateStats();
    renderDataTable();
    updateRekap();
    updateDashboard();
  }

  /* ── List ─────────────────────────────── */
  function renderList(q='') {
    const all=Parcels.getAll();
    const query=q.toLowerCase();
    const filtered=all.filter(p=>
      !query||(p.nop||'').toLowerCase().includes(query)||(p.subjek||'').toLowerCase().includes(query)||(p.alamat||'').toLowerCase().includes(query)
    );

    const el=document.getElementById('parcel-list');
    const em=document.getElementById('list-empty');
    const co=document.getElementById('list-count');
    if (co) co.textContent=all.length;

    if (!filtered.length) {
      el.innerHTML=''; el.appendChild(em); em.classList.remove('hidden'); return;
    }
    em.classList.add('hidden');

    el.innerHTML=filtered.map(p=>{
      const dc={Terdaftar:'green','Belum Terdaftar':'amber',Sengketa:'red'}[p.status]||'green';
      return `<div class="pcard${p.id===Parcels.getEditId()?' sel':''}" id="pc-${p.id}" onclick="_pcClick(${p.id})">
        <span class="pc-dot ${dc}"></span>
        <div class="pc-nop">${_e(p.nop||'(NOP belum diisi)')}</div>
        <div class="pc-name">${_e(p.subjek||'')}</div>
        <div class="pc-chips">
          <span class="chip b">${Math.round(p.bumi||0).toLocaleString('id-ID')} m²</span>
          <span class="chip">${Math.round(p.bang||0).toLocaleString('id-ID')} m²</span>
          ${p.kelas?`<span class="chip">${_e(p.kelas.split(' - ')[0])}</span>`:''}
        </div>
      </div>`;
    }).join('');
  }

  function filterList(q) { renderList(q); }

  /* ── Stats ───────────────────────────── */
  function updateStats() {
    const s=Parcels.stats();
    _set('ms-total',s.total);
    _set('ms-bumi',Math.round(s.bumi).toLocaleString('id-ID'));
    _set('ms-bang',Math.round(s.bang).toLocaleString('id-ID'));
    _set('ms-reg',s.reg);
  }

  /* ── Dashboard ───────────────────────── */
  function updateDashboard() {
    const s=Parcels.stats();
    const cfg=Config.get();
    _set('dash-title','Desa '+cfg.desa);
    _set('dash-sub','Kecamatan '+cfg.kec+', Kabupaten '+cfg.kab);
    _set('kpi-total',s.total);
    _set('kpi-reg',s.reg);
    _set('kpi-unreg',s.unreg);
    _set('kpi-luas',Geo.fmtArea(s.bumi));
    _set('kpi-luas-ha','≈ '+Geo.toHa(s.bumi));

    // Recent list (last 6)
    const all=Parcels.getAll();
    const recent=all.slice(-6).reverse();
    const rl=document.getElementById('recent-list');
    if (rl) {
      if (!recent.length) { rl.innerHTML='<div class="rl-empty">Belum ada data bidang tanah</div>'; }
      else {
        rl.innerHTML=recent.map(p=>{
          const dc={Terdaftar:'green','Belum Terdaftar':'amber',Sengketa:'red'}[p.status]||'green';
          return `<div class="rl-item" onclick="App.navigate('peta')">
            <span class="rl-dot ${dc}"></span>
            <span class="rl-nop">${_e(p.nop||'—')}</span>
            <span class="rl-name">${_e(p.subjek||'')}</span>
            <span class="rl-luas">${Math.round(p.bumi||0).toLocaleString('id-ID')} m²</span>
          </div>`;
        }).join('');
      }
    }

    // Status chart
    const sc=document.getElementById('status-chart');
    if (sc) {
      const max=s.total||1;
      sc.innerHTML=[
        {label:'Terdaftar',count:s.reg,cls:'green'},
        {label:'Belum Terdaftar',count:s.unreg,cls:'amber'},
        {label:'Sengketa',count:s.sengketa||0,cls:'red'}
      ].map(({label,count,cls})=>`
        <div class="sc-item">
          <div class="sc-top"><span class="sc-name">${label}</span><span class="sc-count">${count}</span></div>
          <div class="sc-bar"><div class="sc-fill ${cls}" style="width:${(count/max*100).toFixed(1)}%"></div></div>
        </div>
      `).join('');
    }

    // Kelas dist
    const kd=document.getElementById('kelas-dist');
    if (kd) {
      const dist=Parcels.kelasDist();
      const entries=Object.entries(dist).sort((a,b)=>b[1]-a[1]);
      const mx=entries.reduce((m,[,n])=>Math.max(m,n),0)||1;
      if (!entries.length) { kd.innerHTML='<div class="kd-empty">Belum ada data</div>'; }
      else { kd.innerHTML=entries.slice(0,6).map(([name,count])=>`
        <div class="kd-item">
          <span class="kd-name">${_e(name.split(' - ')[0]||name)}</span>
          <div class="kd-bar-wrap"><div class="kd-bar" style="width:${(count/mx*100).toFixed(1)}%"></div></div>
          <span class="kd-n">${count}</span>
        </div>`).join(''); }
    }
  }

  /* ── Data table ──────────────────────── */
  function renderDataTable(q='') {
    const all=Parcels.getAll();
    const query=q.toLowerCase();
    const data=all.filter(p=>
      !query||(p.nop||'').toLowerCase().includes(query)||(p.subjek||'').toLowerCase().includes(query)||(p.alamat||'').toLowerCase().includes(query)
    );
    _set('dt-count',all.length+' record');

    const tbody=document.getElementById('dt-body');
    const empty=document.getElementById('dt-empty');
    if (!tbody) return;
    if (!data.length) { tbody.innerHTML=''; empty&&empty.classList.remove('hidden'); return; }
    empty&&empty.classList.add('hidden');

    const bcls={Terdaftar:'green','Belum Terdaftar':'amber',Sengketa:'red'};
    tbody.innerHTML=data.map(p=>`<tr>
      <td style="font-family:'JetBrains Mono',monospace;font-size:11px">${_e(p.nop||'—')}</td>
      <td>${_e(p.subjek||'—')}</td>
      <td>${_e(p.kelas||'—')}</td>
      <td style="text-align:right;font-family:'JetBrains Mono',monospace">${Math.round(p.bumi||0).toLocaleString('id-ID')}</td>
      <td style="text-align:right;font-family:'JetBrains Mono',monospace">${Math.round(p.bang||0).toLocaleString('id-ID')}</td>
      <td>${_e(p.alamat||'—')}</td>
      <td><span class="sbadge ${bcls[p.status]||'green'}"><span class="sbadge-dot"></span>${_e(p.status)}</span></td>
      <td><button class="tbl-act" onclick="_jumpPeta(${p.id})">Lihat Peta</button></td>
    </tr>`).join('');
  }

  function filterData(q) { renderDataTable(q); }

  /* ── Rekap ───────────────────────────── */
  function updateRekap() {
    const s=Parcels.stats(); const cfg=Config.get();
    _set('rekap-loc',`Desa ${cfg.desa}, Kecamatan ${cfg.kec}, Kabupaten ${cfg.kab}`);
    _set('rk-total',s.total); _set('rk-reg',s.reg);
    _set('rk-unreg',s.unreg); _set('rk-sengketa',s.sengketa||0);
    _set('rk-bumi',Math.round(s.bumi).toLocaleString('id-ID')+' m²');
    _set('rk-bang',Math.round(s.bang).toLocaleString('id-ID')+' m²');
    _set('rk-bumi-ha','≈ '+Geo.toHa(s.bumi));
    _set('rk-bang-ha','≈ '+Geo.toHa(s.bang));
    _set('rk-avg',(s.total?Math.round(s.bumi/s.total):0).toLocaleString('id-ID')+' m²');
    _set('rk-cov',(s.bumi?((s.bang/s.bumi)*100).toFixed(1):0)+'%');

    // Kelas chart
    const kc=document.getElementById('rkelas-chart');
    if (kc) {
      const dist=Parcels.kelasDist();
      const entries=Object.entries(dist).sort((a,b)=>b[1]-a[1]);
      const mx=entries.reduce((m,[,n])=>Math.max(m,n),0)||1;
      if (!entries.length) { kc.innerHTML='<div style="font-size:12px;color:var(--ink3);padding:8px 0">Belum ada data</div>'; }
      else kc.innerHTML=entries.map(([name,count])=>`
        <div class="rkc-row">
          <span class="rkc-name">${_e(name)}</span>
          <div class="rkc-bar"><div class="rkc-fill" style="width:${(count/mx*100).toFixed(1)}%"></div></div>
          <span class="rkc-count">${count}</span>
        </div>`).join('');
    }

    // Rekap summary table
    const rb=document.getElementById('rekap-tbody');
    if (rb) {
      const groups={};
      Parcels.getAll().forEach(p=>{ if(!groups[p.status]) groups[p.status]={count:0,bumi:0,bang:0}; groups[p.status].count++; groups[p.status].bumi+=p.bumi||0; groups[p.status].bang+=p.bang||0; });
      if (!Object.keys(groups).length) rb.innerHTML='<tr><td colspan="4" style="text-align:center;color:var(--ink3);padding:16px">Belum ada data</td></tr>';
      else rb.innerHTML=Object.entries(groups).map(([st,g])=>`<tr>
        <td>${_e(st)}</td>
        <td style="text-align:right;font-family:'JetBrains Mono',monospace">${g.count}</td>
        <td style="text-align:right;font-family:'JetBrains Mono',monospace">${Math.round(g.bumi).toLocaleString('id-ID')}</td>
        <td style="text-align:right;font-family:'JetBrains Mono',monospace">${Math.round(g.bang).toLocaleString('id-ID')}</td>
      </tr>`).join('');
    }
  }

  /* ── Form ───────────────────────────── */
  function closeForm() {
    document.getElementById('form-empty')?.classList.remove('hidden');
    document.getElementById('form-content')?.classList.add('hidden');
    document.getElementById('area-hud')?.classList.add('hidden');
    Parcels.setEditId(null);
    Parcels.setPending(null);
    document.querySelectorAll('.pcard').forEach(e=>e.classList.remove('sel'));
  }

  /* ── Helpers ─────────────────────────── */
  function _set(id,val) { const el=document.getElementById(id); if(el) el.textContent=val; }
  function _e(str) { return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  return { toast,refresh,renderList,filterList,updateStats,updateDashboard,renderDataTable,filterData,updateRekap,closeForm };
})();

// Global helpers for inline onclick
function _pcClick(id) {
  if (window.MapEngine) { MapEngine.enterEdit(id); }
  const p=Parcels.getById(id);
  if (p?.layer) { p.layer.fire('click'); }
}
function _jumpPeta(id) {
  App.navigate('peta');
  setTimeout(()=>{
    const p=Parcels.getById(id);
    if (p?.layer) MapEngine.getMap().fitBounds(p.layer.getBounds(),{padding:[60,60]});
  },80);
}
