// The families as the docs' own picture lists them (shots.json), each with the colour of its desktop.
import '@fontsource-variable/google-sans-flex/rond.css';
import '@fontsource/selawik/400.css';
import '@fontsource/selawik/600.css';
import '@fontsource-variable/montserrat';
import '@fontsource-variable/geist';
import '@fontsource-variable/jetbrains-mono';
import '../styles/faces.css';
import shots from '../shots.generated.json';
import { groundOf } from './ground';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const pictures = shots.families;
// The part of its picture a spine shows, on the landing and on the link's card.
const at: Record<string, number> = { ii: 0.66, waffle: 0.6, iris: 0.5, nihil: 0.42, ansi: 0.5 };
export const families = await Promise.all((pictures?.variants ?? []).map(async (variant) => {
	const src = `${pictures.at}${variant.file}`;
	return { id: variant.family, name: variant.label, src, at: at[variant.family] ?? 0.5, ground: await groundOf(src.slice(base.length - 1)) };
}));

// The docs pages about one family wear its colour and its type.
const pages: Record<string, string> = {
	material: 'ii', 'editorial-style': 'ii', 'organic-edge': 'ii', 'reference-material': 'ii',
	waffle: 'waffle', 'reference-waffle': 'waffle',
	iris: 'iris', airisu: 'iris', prism: 'iris', 'reference-iris': 'iris',
	nihil: 'nihil', 'reference-nihil': 'nihil',
	ansi: 'ansi', 'reference-ansi': 'ansi',
};
export const familyOf = (slug: string) => families.find((family) => family.id === pages[slug]);
