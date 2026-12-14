// Where iNiR runs, as inir/docs/COMPOSITORS.md says it: Niri and Umbriel are supported, Hyprland 0.55+ and Jay are
// experimental. Every page that names compositors reads them from here.
export const compositors = [
	{ name: 'Niri', href: 'https://github.com/YaLTeR/niri', experimental: false },
	{ name: 'Umbriel', href: 'https://github.com/noctalia-dev/umbriel', experimental: false },
	{ name: 'Hyprland', href: 'https://hypr.land', experimental: true },
	{ name: 'Jay', href: 'https://github.com/mahkoh/jay', experimental: true },
];

/** "a, b and c" */
export const listOf = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const tried = compositors.filter((c) => c.experimental);
export const supported = listOf(compositors.filter((c) => !c.experimental).map((c) => c.name));
/** "Runs on Niri and Umbriel. Hyprland and Jay are experimental." */
export const runsOn = `Runs on ${supported}. ${listOf(tried.map((c) => c.name))} ${tried.length > 1 ? 'are' : 'is'} experimental.`;
