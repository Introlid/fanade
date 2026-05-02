/* SIPADES — Geometry */
const Geo = (() => {
  const R = 6371000;
  function area(pts) {
    if (!pts||pts.length<3) return 0;
    let a=0; const n=pts.length;
    for (let i=0,j=n-1;i<n;j=i++) {
      const xi=pts[i][1]*Math.PI/180*R*Math.cos(pts[i][0]*Math.PI/180);
      const yi=pts[i][0]*Math.PI/180*R;
      const xj=pts[j][1]*Math.PI/180*R*Math.cos(pts[j][0]*Math.PI/180);
      const yj=pts[j][0]*Math.PI/180*R;
      a+=(xi*yj-xj*yi);
    }
    return Math.abs(a/2);
  }
  function perimeter(pts) {
    if (!pts||pts.length<2) return 0;
    let d=0; const n=pts.length;
    for (let i=0;i<n;i++) { const j=(i+1)%n; d+=hav(pts[i],pts[j]); }
    return d;
  }
  function hav(a,b) {
    const dLat=(b[0]-a[0])*Math.PI/180, dLng=(b[1]-a[1])*Math.PI/180;
    const h=Math.sin(dLat/2)**2+Math.cos(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.sin(dLng/2)**2;
    return R*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
  }
  function fmtArea(m2) {
    if (m2>=10000) return (m2/10000).toLocaleString('id-ID',{minimumFractionDigits:3,maximumFractionDigits:3})+' ha';
    return Math.round(m2).toLocaleString('id-ID')+' m²';
  }
  function fmtDist(m) {
    if (m>=1000) return (m/1000).toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2})+' km';
    return Math.round(m).toLocaleString('id-ID')+' m';
  }
  function toHa(m2) { return (m2/10000).toLocaleString('id-ID',{minimumFractionDigits:4,maximumFractionDigits:4})+' ha'; }
  return { area, perimeter, fmtArea, fmtDist, toHa };
})();
