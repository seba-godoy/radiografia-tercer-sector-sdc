/** URLs de la edición descriptiva; el selector canónico y sus datos no cambian. */
import {construirEnlace as originalUrl, leerEnlace as originalRead} from '/analisis/px-r1-3-selector.mjs';

export const PAGE = '/preview/descriptiva/index.html';
export const isMethods = () => new URLSearchParams(location.search).get('vista') === 'fuentes';

export function construirEnlace(state, data) {
  const url = new URL(originalUrl({...state, section: 'problemas'}, data), 'https://sdc.local');
  return PAGE + url.search;
}

export function leerEnlace(href, data) {
  const url = new URL(href, 'https://sdc.local');
  url.pathname = '/problemas';
  return originalRead(url.href, data);
}
