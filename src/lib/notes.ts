// How a release note is shown, never what it says: people look before they read, so a note is a short headline with
// the rest under it, and notes about one family gather on that family's colour.
import type { Item } from './data';

export type Note = { head: string; rest: string; more: string; refs: string };
export type Tile = { family: string | null; name: string; notes: Note[]; wide?: boolean };

const plain = (html: string) => html.replace(/<[^>]+>/g, '');
const closed = (html: string) => ['a', 'code', 'strong', 'em'].every((tag) => html.split(new RegExp(`<${tag}[ >]`)).length === html.split(`</${tag}>`).length);
/** Where the first match outside a link, code or bold starts, or -1. */
const at = (html: string, mark: RegExp, from = 0) => [...html.matchAll(mark)].find((m) => m.index >= from && closed(html.slice(0, m.index)))?.index ?? -1;
const STOP = /[.!?] (?=[A-Z<])/g;
const TURN = /(?:: |; |, (?=(?:which|with|for|an?|so|where|and its|independent|including|instead) ))/g;
const REFS = /\s*\(((?:(?:, | and )?<a [^>]*>[^<]*#\d+<\/a>)+)\)/g;
const upper = (html: string) => (/^[a-z]+[\s,]/.test(html) ? html[0].toUpperCase() + html.slice(1) : html);

export function note(item: Item): Note {
	const refs: string[] = [];
	const html = item.html.replace(REFS, (_, links) => { refs.push(links); return ''; }).trim();
	let head = item.name ? item.name.replace(/&/g, '&amp;').replace(/</g, '&lt;') : html;
	let rest = item.name ? html : '';
	if (!item.name) {
		// The tab already says New or Fixed.
		const stop = at(head, STOP);
		if (stop > 0) [head, rest] = [head.slice(0, stop), head.slice(stop + 2)];
		head = head.replace(/^Fixed /, '').replace(/^Added (?!.* to )/, '');
		const turn = plain(head).length > 62 ? at(head, TURN, 5) : -1;
		if (turn > 0) [head, rest] = [head.slice(0, turn), `${upper(head.slice(turn + 2).replace(/^(?:which|and) /, ''))}${rest ? `. ${rest}` : /[.]$/.test(head) ? '' : '.'}`];
		if (head !== html) head = upper(head);
		head = head.replace(/\.$/, '');
	}
	rest = upper(rest);
	let more = '';
	if (plain(rest).length > 220) {
		const cut = at(rest, STOP, 80);
		if (cut > 0 && rest.length - cut > 60) [rest, more] = [rest.slice(0, cut + 1), rest.slice(cut + 2)];
	}
	return { head, rest, more, refs: refs.join(', ') };
}

const FAMILIES: [string, string, RegExp][] = [
	['ii', 'Material', /\bMaterial\b/], ['waffle', 'Waffle', /\bWaffle\b/],
	['iris', 'iRiS', /\b(?:iRiS|Island|AIRISU|Prism)\b/], ['nihil', 'NiHiL', /\bNiHiL\b/],
	['ansi', 'ANSi', /\bANSi\b/],
];

/** A list of notes as tiles: the areas it was written in, then each family with what is only its own. */
export function tiles(items: Item[]): Tile[] {
	const areas = new Map<string, Tile>(), own = new Map<string, Tile>();
	for (const item of items) {
		const shown = note(item);
		const open = !item.group || /famil/i.test(item.group);
		const named = FAMILIES.filter(([, name, word]) => item.group === name || (open && word.test(`${item.name ?? ''} ${plain(shown.head)}`)));
		const family = named.length === 1 ? named[0] : null;
		const name = family?.[1] ?? (!item.group ? 'The shell' : /famil/i.test(item.group) ? 'Every family' : item.group);
		const into = family ? own : areas;
		if (!into.has(name)) into.set(name, { family: family?.[0] ?? null, name, notes: [] });
		into.get(name)!.notes.push(shown);
	}
	return level([...areas.values(), ...FAMILIES.flatMap(([, name]) => own.get(name) ?? [])]);
}

// The board fills three columns one after another (site.css), so tiles go in the order that leaves them level: the
// tallest first, each into the shortest column so far. One that outweighs the rest takes the whole width instead.
function level(all: Tile[]): Tile[] {
	const lines = (html: string, wide: number) => Math.ceil(plain(html).length / wide);
	const height = (tile: Tile) => 90 + tile.notes.reduce((sum, one) => sum + 15 + 22 * (lines(one.head, 44) + lines(one.rest, 56) + (one.more ? 1 : 0)), 0);
	const total = all.reduce((sum, tile) => sum + height(tile), 0);
	const wide = all.filter((tile) => tile.notes.length > 3 && height(tile) > total * 0.42).map((tile) => ({ ...tile, wide: true }));
	const columns = [0, 1, 2].map(() => ({ height: 0, tiles: [] as Tile[] }));
	for (const tile of all.filter((one) => !wide.some((big) => big.name === one.name)).toSorted((a, b) => height(b) - height(a))) {
		const column = columns.reduce((least, one) => (one.height < least.height ? one : least));
		column.tiles.push(tile);
		column.height += height(tile);
	}
	return [...wide, ...columns.toSorted((a, b) => b.height - a.height).flatMap((column) => column.tiles.toSorted((a, b) => all.indexOf(a) - all.indexOf(b)))];
}
