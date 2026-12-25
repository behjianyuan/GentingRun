import { CarSpec } from './cars';

export const KINDS = ['Sedans and hatchbacks', 'SUVs', 'MPVs', 'Sports cars', 'Race cars', 'Electric'];
const SPORT = /^(mx5|supra|gr-yaris|civic-type-r|bmw330i|arteon)$/, MPV = /^(innova|alphard|vellfire)$/;
/** Which group a car is listed under: an index into KINDS. */
export const kindOf = (c: CarSpec) => (c.box === 'ev' && !c.hybrid ? 5 : c.aero ? 4 : SPORT.test(c.id) ? 3 : MPV.test(c.id) ? 2 : c.h > 1.55 ? 1 : 0);

/** Fills the dialog with every car, grouped, and returns the function that opens it with the current car marked. */
export function garage(el: HTMLDialogElement, cars: CarSpec[], pick: (i: number) => void) {
  const card = (c: CarSpec, i: number) => `<button data-i="${i}"><i style="background:${c.paint.hex}"></i><b>${c.name}</b><span>${c.variant}</span><small>${Math.round(c.hp)} hp${c.sprint ?? c.sprintEst ? ` · 0-100 in ${c.sprint ?? c.sprintEst} s` : ''}</small></button>`;
  el.innerHTML = `<header><h2>Choose your car</h2><button aria-label="Close">✕</button></header>` + KINDS.map((k, n) => `<section><h3>${k}</h3><div>${cars.map((c, i) => (kindOf(c) === n ? card(c, i) : '')).join('')}</div></section>`).join('');
  el.onclick = (e) => { const b = (e.target as Element).closest('button'); if (b?.dataset.i) pick(+b.dataset.i); if (b || e.target === el) el.close(); }; // a click on the backdrop lands on the dialog itself
  return (now: number) => { el.querySelectorAll<HTMLElement>('[data-i]').forEach((b) => b.toggleAttribute('aria-current', +b.dataset.i! === now)); el.showModal(); el.querySelector<HTMLElement>('[aria-current]')?.focus(); };
}
