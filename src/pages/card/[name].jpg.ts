import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { cards, size } from '../../lib/card';

export const getStaticPaths = () => Object.keys(cards).map((name) => ({ params: { name } }));
export const GET: APIRoute = async ({ params }) => {
	const whole = await (await cards[params.name!].make()).png().toBuffer();
	return new Response(new Uint8Array(await sharp(whole).resize(size.width, size.height, { fit: 'cover', position: 'top' }).jpeg({ quality: 88, mozjpeg: true }).toBuffer()));
};
