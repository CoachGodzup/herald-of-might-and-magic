/* Board Game Icons by Kenney (CC0), written by tools/build-ui.py; the Maltese cross, laurel and skull are drawn for the game. */
import ICONS from './icons.json';

export type IconName = keyof typeof ICONS;

/** `icon('scudo')` is decorative; `icon('scudo', 'Scudo')` has a name for screen readers. */
export const icon = (name: IconName, label?: string): string =>
  `<svg class="ico" viewBox="-32 -32 64 64" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${ICONS[name]}</svg>`;

export const iconPaths = (name: IconName): string => ICONS[name];

/** Fills the `[data-ico]` buttons written in the HTML. */
export function drawIcons(): void {
  document
    .querySelectorAll<HTMLElement>('[data-ico]')
    .forEach(el => el.insertAdjacentHTML('afterbegin', icon(el.dataset.ico as IconName)));
}
