// Caricato prima della pagina per evitare il lampo di tema sbagliato.
try {
  const t = JSON.parse(localStorage.getItem('polferino.impostazioni') || '{}').tema;
  if (t) document.documentElement.dataset.tema = t;
} catch { /* impostazioni illeggibili: tema del telefono */ }
