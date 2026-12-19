// Panneau complet d'un cartel (ou d'un mur de texte) : image agrandie, texte, « Influence », source
import { typo } from './content.js';

const p = (className, text) => Object.assign(document.createElement('p'), { className, textContent: typo(text) });

export function createCartelPanel() {
  const $ = (id) => document.getElementById(id);
  const root = $('cartel');
  const els = {
    figure: $('cartel-figure'), img: $('cartel-img'), manque: $('cartel-manque'),
    surtitre: $('cartel-surtitre'), titre: $('cartel-titre'), lignes: $('cartel-lignes'),
    corps: $('cartel-corps'), blocs: $('cartel-blocs'), source: $('cartel-source'), fermer: $('cartel-fermer'),
  };
  let open = false;
  let onClose = () => {};

  function render(c) {
    els.figure.hidden = !c.image;
    if (c.image) {
      els.img.hidden = false;
      els.manque.hidden = true;
      els.img.onerror = () => {
        els.img.hidden = true;
        els.manque.hidden = false;
        els.manque.textContent = `Image à fournir : ${c.image}`;
      };
      els.img.alt = c.titre;
      els.img.src = c.image;
    }
    els.surtitre.textContent = typo(c.surtitre);
    els.titre.textContent = typo(c.titre);
    els.titre.classList.toggle('italique', !!c.titreItalique);
    els.lignes.replaceChildren(...(c.lignes ?? []).map((l) => p('cartel-ligne', l)));
    els.corps.textContent = typo(c.texte);
    els.blocs.replaceChildren(...(c.blocs ?? []).map((b) => {
      const d = document.createElement('div');
      d.className = 'cartel-bloc';
      d.append(p('cartel-label', b.label), p('', b.texte));
      return d;
    }));
    els.source.textContent = typo(c.source);
  }

  const api = {
    open(c) {
      render(c);
      root.hidden = false;
      open = true;
    },
    close(how) {
      if (!open) return;
      root.hidden = true;
      open = false;
      onClose(how);
    },
    onClose(fn) { onClose = fn; },
    get isOpen() { return open; },
  };
  els.fermer.addEventListener('click', () => api.close('bouton'));
  root.addEventListener('mousedown', (e) => { if (e.target === root) api.close('fond'); });
  addEventListener('keydown', (e) => { if (open && e.code === 'Escape') api.close('echap'); });
  return api;
}
