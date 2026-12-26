// The page takes its colour from the picture on it, as the shell does from the wallpaper. Read at build time: the
// picture's strongest hue, at the lightness from 0.68 up where sRGB holds the most of it, so black type reads on any,
// and never past the chroma of a printed ink: magenta goes fluorescent on a screen. A picture without colour gives a
// silver page: its strongest hue is some icon in the dock.
import { join } from 'node:path';
import sharp from 'sharp';

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

function lab([r, g, b]: number[]) {
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function inGamut(L: number, C: number, hue: number) {
	const a = C * Math.cos(hue), b = C * Math.sin(hue);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
		.every((v) => v >= -0.0005 && v <= 1.0005);
}

/** "--ground: …; --ink: …" for a picture under public/. */
export async function groundOf(path: string): Promise<string> {
	const { data } = await sharp(join(process.cwd(), 'public', path)).resize(96, 54, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
	const bins = Array.from({ length: 24 }, () => ({ weight: 0, a: 0, b: 0 }));
	for (let i = 0; i < data.length; i += 3) {
		const [a, b] = lab([data[i], data[i + 1], data[i + 2]].map((v) => linear(v / 255)));
		const chroma = Math.hypot(a, b);
		if (chroma < 0.05) continue;
		const bin = bins[Math.floor(((Math.atan2(b, a) / (2 * Math.PI) + 1) % 1) * 24)];
		const weight = chroma ** 2;
		bin.weight += weight;
		bin.a += a * weight;
		bin.b += b * weight;
	}
	if (bins.reduce((sum, bin) => sum + bin.weight, 0) / (data.length / 3) < 0.0008) return '--ground: oklch(0.83 0 0); --ink: oklch(0.17 0 0)';
	const top = bins.reduce((best, bin) => (bin.weight > best.weight ? bin : best));
	const hue = Math.atan2(top.b, top.a);
	let best = { L: 0.7, C: 0 };
	for (let L = 0.68; L <= 0.88; L += 0.01) {
		let C = 0;
		while (inGamut(L, C + 0.005, hue)) C += 0.005;
		if (C > best.C) best = { L, C };
	}
	const degrees = ((hue * 180) / Math.PI + 360) % 360;
	return `--ground: oklch(${best.L.toFixed(2)} ${Math.min(0.19, best.C * 0.96).toFixed(3)} ${degrees.toFixed(1)}); --ink: oklch(0.17 0.035 ${degrees.toFixed(1)})`;
}
