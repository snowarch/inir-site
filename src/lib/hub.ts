// The catalogue as the site shows it: each item on the colour of its own preview, and how many people use it.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { hub, type HubItem } from './data';
import { families } from './families';
import { groundOf } from './ground';

// In the order people look for them, each with what it is; a kind the site doesn't know yet still shows.
export const kinds: Record<string, [string, string]> = {
	family: ['Families', 'The whole desktop'], design: ['Designs', 'A new look for iRiS'], widget: ['Widgets', 'For your desktop'],
	component: ['Components', 'Tools that open in the shell'], theme: ['Colour themes', 'For Material and Waffle'],
	'iris-theme': ['iRiS themes', 'Colour, glass and motion'], webapp: ['Web apps', 'In a sidebar'],
};
const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
const docsOf = (item: HubItem) => {
	const name = item.id === 'ii' ? 'material' : item.id;
	return existsSync(join(process.cwd(), 'src', 'content', 'docs', 'docs', `${name}.md`)) ? name : null;
};
export const items = await Promise.all((hub?.items ?? []).map(async (item) => ({
	...item,
	ground: families.find((family) => family.id === item.id)?.ground ?? (item.preview ? await groundOf(`hub/${item.preview}`) : ''),
	people: item.installs ? `${short(item.installs)} have it` : item.downloads ? `${short(item.downloads)} downloads` : null,
	// Likes, then the three reactions most used, given from the shell's Hub.
	reactions: [...(item.votesUp ? [['\u{1F44D}', item.votesUp] as const] : []), ...Object.entries(item.reactions ?? {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3)]
		.map(([emoji, n]) => `${emoji} ${short(n)}`),
	docs: docsOf(item),
})));
export type Shown = (typeof items)[number];
