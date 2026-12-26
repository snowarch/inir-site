// The picture a link to the site shows where it is pasted: 1200 × 630, made at build time from the same screenshots the
// page has. JPEG, because not every chat reads WebP there.
import { join } from 'node:path';
import sharp from 'sharp';
import { releases, version } from './data';
import { families } from './families';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const picture = (src: string) => sharp(join(process.cwd(), 'public', src.slice(base.length - 1)));
export const size = { width: 1200, height: 630 };

// The landing's cover: the first family open, the others as spines beside it.
async function shelf() {
	const gap = 8, spine = 112;
	const open = size.width - (spine + gap) * (families.length - 1);
	let left = 0;
	const parts = await Promise.all(families.map(async (family, index) => {
		const width = index === 0 ? open : spine;
		const at = left;
		left += width + gap;
		const whole = Math.round((size.height * 16) / 9);
		const from = Math.max(0, Math.min(whole - width, Math.round(whole * (index === 0 ? 0.44 : family.at) - width / 2)));
		return { input: await picture(family.src).resize(whole, size.height, { fit: 'cover' }).extract({ left: from, top: 0, width, height: size.height }).toBuffer(), left: at, top: 0 };
	}));
	return sharp({ create: { ...size, channels: 3, background: '#120d03' } }).composite(parts);
}

const hero = releases[0]?.hero;
// What a card shows: the page it belongs to and what a screen reader says of it.
export const cards: Record<string, { alt: string; make: () => Promise<sharp.Sharp> }> = {
	home: families.length
		? { alt: `The desktop in each of the ${families.length} families: ${families.map((family) => family.name).join(', ')}`, make: shelf }
		: { alt: 'The iNiR desktop', make: async () => picture(`${base}shots/readme-hero.webp`) },
	...(hero ? { changelog: { alt: `iNiR ${version}`, make: async () => picture(hero) } } : {}),
	...Object.fromEntries(families.map((family) => [family.id, { alt: `The ${family.name} desktop`, make: async () => picture(family.src) }])),
};
export const cardOf = (name: string | undefined) => {
	const id = name && cards[name] ? name : 'home';
	return { ...size, alt: cards[id].alt, src: new URL(`${base}card/${id}.jpg`, import.meta.env.SITE).href };
};
