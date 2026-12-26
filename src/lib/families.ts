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
export const families = await Promise.all((pictures?.variants ?? []).map(async (variant) => {
	const src = `${pictures.at}${variant.file}`;
	return { id: variant.family, name: variant.label, src, ground: await groundOf(src.slice(base.length - 1)) };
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
