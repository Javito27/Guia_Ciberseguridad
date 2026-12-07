(() => {
  const input = document.getElementById('search');
  if (!input) return;

  const norm = s => s.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // Botones que llevan a un writeup
  const items = [...document.querySelectorAll('.resource')].map(el => {
    const a = el.matches('a[href]') ? el : (el.querySelector('a[href]') || el.closest('a[href]'));
    return a && /writeup/i.test(a.getAttribute('href')) ? { el, url: a.href, text: null } : null;
  }).filter(Boolean);

  if (!items.length) return;

  // Abre la página del writeup en un iframe invisible y espera a que cargue su texto
  function leerWriteup(url) {
    return new Promise(resolve => {
      const f = document.createElement('iframe');
      f.src = url;
      f.setAttribute('aria-hidden', 'true');
      f.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;border:0;left:-9999px';

      const fin = texto => { f.remove(); resolve(texto); };

      f.addEventListener('load', () => {
        let anterior = '', estable = 0, intentos = 0;
        const t = setInterval(() => {
          intentos++;
          let txt = '';
          try { txt = f.contentDocument.body.innerText; } catch { clearInterval(t); return fin(''); }
          estable = (txt === anterior && txt.length > 0) ? estable + 1 : 0;
          anterior = txt;
          if (estable >= 3 || intentos > 40) { clearInterval(t); fin(norm(txt)); }
        }, 150);
      });
      f.addEventListener('error', () => fin(''));
      document.body.appendChild(f);
    });
  }

  // Muestra los botones cuyo writeup contiene la búsqueda
  function aplicar() {
    const q = norm(input.value).trim();
    if (!q) return;
    let rescatados = 0;
    items.forEach(({ el, text }) => {
      if (el.hidden && text && text.includes(q)) {
        el.hidden = false;
        const panel = el.closest('.panel, .article-section');
        if (panel) panel.hidden = false;
        rescatados++;
      }
    });
    if (rescatados) {
      const vacio = document.getElementById('empty-state') || document.getElementById('empty-state-index');
      if (vacio) vacio.hidden = true;
    }
  }

  // Se ejecuta DESPUÉS de tu filtro actual (por orden de carga)
  input.addEventListener('input', aplicar);

  // Indexa los writeups de 4 en 4 al cargar la página
  (async () => {
    const cola = [...items];
    const worker = async () => {
      while (cola.length) {
        const it = cola.shift();
        it.text = await leerWriteup(it.url);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    aplicar(); // por si ya habían escrito algo mientras se indexaba
  })();
})();