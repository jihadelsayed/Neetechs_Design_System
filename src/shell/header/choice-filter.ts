/** Shows only the choices whose text contains the filter value; announces an empty result. */
export function ntFilterChoices(input: HTMLInputElement): void {
  const section = input.closest('.nt-profile-menu__section, .nt-mobile-nav__section');
  if (!section) return;
  const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let matches = 0;
  for (const choice of section.querySelectorAll<HTMLElement>('[data-nt-choice-text]')) {
    const text = choice.dataset.ntChoiceText ?? '';
    const match = words.every((word) => text.includes(word));
    choice.hidden = !match;
    if (match) matches += 1;
  }
  const empty = section.querySelector<HTMLElement>('[data-nt-choice-empty]');
  if (empty) empty.hidden = matches > 0;
}
