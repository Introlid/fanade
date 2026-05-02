/* SIPADES — Config */
const DEFAULT_CONFIG = { desa:'Lestari', kec:'Patianrowo', kab:'Nganjuk', lat:-7.5796515, lng:112.108598, zoom:19 };
const Config = (() => {
  const KEY = 'sipades_config';
  function load() { try { const s=localStorage.getItem(KEY); return s?{...DEFAULT_CONFIG,...JSON.parse(s)}:{...DEFAULT_CONFIG}; } catch{return{...DEFAULT_CONFIG};} }
  function save(c) { localStorage.setItem(KEY,JSON.stringify(c)); }
  function get() { return load(); }
  function label(c) { return `Desa ${c.desa}, ${c.kec}, ${c.kab}`; }
  return { get, save, label, DEFAULT: DEFAULT_CONFIG };
})();
