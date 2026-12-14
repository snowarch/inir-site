// iNiR's own light, drawn in the browser: LightForm (a family's form, lit on black, as the welcome's posters show it)
// and GlyphDissolve (a picture that leaves toward the words instead of ending in an edge). The fragment shaders are
// inir/modules/common/glyph/LightForm.frag and GlyphDissolve.frag, ported to WebGL 2 as they are.
// One hidden WebGL canvas draws every frame and hands it to the visible 2D canvas. Nothing runs at rest: a frame is
// drawn when something asks for it. Without WebGL 2 the page keeps what it drew without it.

const head = `#version 300 es
precision highp float;
out vec4 fragColor;
`;

const lightForm = `${head}
uniform vec4 box;
uniform vec4 rim;
uniform vec4 warm;
uniform vec4 groundColour;
uniform vec4 pose;
uniform vec4 lean;
const float PI = 3.14159265;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fibres(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.13 + 7.1) + 0.15 * noise(p * 4.31 + 3.7); }
vec3 vivid(vec3 c, float amount) { float grey = dot(c, vec3(0.3, 0.59, 0.11)); return clamp(mix(vec3(grey), c, amount), 0.0, 1.0); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec2 petal(vec2 p, float angle, float len, float wide, float seed) {
	p = turn(angle) * p;
	float t = p.x / len;
	float across = p.y / len;
	across += 0.05 * sin(t * 3.4 + seed * 5.0) * t;
	float w = wide * pow(clamp(t, 0.0, 1.0), 0.62) * pow(clamp(1.0 - t, 0.0, 1.0), 0.36) * 1.9;
	w *= 1.0 + 0.035 * sin(t * 19.0 + seed * 11.0);
	float d = abs(across) - w;
	float tip = max(t - 1.0, -t);
	d = t > 0.0 && t < 1.0 ? d : length(vec2(max(tip, 0.0), across));
	float inside = smoothstep(0.006, -0.006, d);
	float fan = across / max(w, 0.02);
	float lines = fibres(vec2(fan * 9.0 + seed * 13.0, t * 1.5));
	float veins = pow(lines, 1.7) * 1.9;
	float body = inside * (0.1 + veins * (0.95 * exp(-t * 1.55) + 0.24) + 0.5 * smoothstep(0.09, 0.0, -d) * (0.3 + 0.7 * t));
	float halo = exp(-max(d, 0.0) * 15.0) * (1.0 - inside) * smoothstep(-0.1, 0.35, t) * 0.5;
	return vec2(body, halo);
}
vec2 bloom(vec2 p) {
	vec2 sum = vec2(0.0);
	for (int i = 0; i < 6; i++) { float k = float(i); sum += petal(p, k * PI / 3.0 + 0.16 * sin(k * 2.3), 1.0 + 0.1 * sin(k * 1.9 + 1.0), 0.34, k + 1.0) * 0.8; }
	for (int i = 0; i < 5; i++) { float k = float(i); sum += petal(p, k * PI / 2.5 + 0.5, 0.56 + 0.05 * sin(k * 3.1), 0.3, k + 9.0) * 0.55; }
	sum.x *= mix(0.34, 1.0, smoothstep(0.02, 0.42, length(p)));
	sum.x += 0.75 * exp(-dot(p, p) * 130.0);
	return sum;
}
vec2 iris(vec2 p) {
	float r = length(p);
	float a = atan(p.y, p.x) / (2.0 * PI);
	vec2 ring = vec2(cos(a * 2.0 * PI), sin(a * 2.0 * PI));
	float warp = 0.02 * noise(ring * 6.0 + 2.0);
	float pupil = smoothstep(0.3, 0.335, r + warp);
	float limb = smoothstep(1.0, 0.955, r);
	float lines = fibres(vec2(noise(ring * 21.0 + r * 0.7) * 9.0 + ring.x * 17.0, ring.y * 17.0 + r * 1.2));
	float crypt = smoothstep(0.3, 0.8, noise(ring * 5.0 + vec2(r * 4.0, 1.0)));
	float body = pupil * limb * (0.06 + pow(lines, 1.65) * 1.9 * (0.22 + 0.9 * exp(-pow((r - 0.43) / 0.17, 2.0)) + 0.34 * crypt));
	body += pupil * 0.7 * exp(-pow((r - 0.335) / 0.018, 2.0));
	body += limb * 0.42 * exp(-pow((r - 0.955) / 0.03, 2.0));
	float halo = exp(-max(r - 1.0, 0.0) * 8.5) * step(0.97, r) * 0.6;
	return vec2(body, halo);
}
vec2 eclipse(vec2 p) {
	float r = length(p);
	float a = atan(p.y, p.x);
	float facing = 0.5 + 0.5 * cos(a + 2.2);
	float side = pow(facing, 2.6);
	vec2 ring = p / max(r, 1e-3);
	float lines = fibres(ring * 13.0 + r * 0.25);
	float out_ = max(r - 1.0, 0.0);
	float lit = step(1.0, r) + smoothstep(0.985, 1.0, r) * (1.0 - step(1.0, r));
	float corona = exp(-out_ * mix(17.0, 2.5, side)) * (0.14 + 1.35 * side) * mix(1.0, 0.45 + lines * 1.2, smoothstep(0.0, 0.35, out_));
	float edge = exp(-pow((r - 1.0) / 0.016, 2.0)) * (0.2 + 1.15 * side);
	float inner = exp(-max(1.0 - r, 0.0) * 15.0) * step(r, 1.0) * side * 0.32;
	float halo = exp(-out_ * 4.6) * step(1.0, r) * (0.1 + 0.6 * side);
	return vec2(lit * corona + edge + inner, halo);
}
float slab(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }
vec2 panes(vec2 p) {
	p.x *= 1.0 + 0.2 * p.x;
	p.y *= 1.0 - 0.26 * p.x;
	vec2 sum = vec2(0.0);
	for (int i = 0; i < 4; i++) {
		vec2 at = vec2(i % 2 == 0 ? -0.46 : 0.46, i < 2 ? -0.46 : 0.46);
		vec2 q = p - at;
		float d = slab(q, vec2(0.405), 0.07);
		float inside = smoothstep(0.006, -0.006, d);
		float beam = (p.x * 0.8 + p.y * 0.62) * 1.5;
		float lines = fibres(vec2(beam * 4.6, (p.x - p.y) * 0.6 + float(i) * 0.35));
		float sweep = 0.5 + 0.5 * sin(beam * 2.1 + float(i) * 0.5 - 0.5);
		float body = inside * (0.09 + pow(lines, 1.6) * 1.35 * (0.26 + 0.95 * sweep) + 0.62 * smoothstep(0.05, 0.0, -d) * (0.35 + 0.65 * sweep));
		sum += vec2(body, exp(-max(d, 0.0) * 20.0) * (1.0 - inside) * 0.34);
	}
	return sum;
}
vec2 shine(vec2 p) {
	float kind = lean.z;
	if (kind < 0.5) return bloom(p);
	if (kind < 1.5) return iris(p);
	if (kind < 2.5) return eclipse(p);
	return panes(p);
}
void main() {
	vec2 px = vec2(gl_FragCoord.x, box.y - gl_FragCoord.y);
	float unit = min(box.x, box.y) * pose.z;
	vec2 centre = pose.xy * box.xy + lean.xy * unit * 0.05;
	vec2 p = turn(pose.w) * ((px - centre) / max(unit, 1.0));
	float wake = rim.a;
	float spread = mix(0.004, 0.015, wake);
	vec2 r = shine(p * (1.0 + spread));
	vec2 g = shine(p);
	vec2 b = shine(p * (1.0 - spread));
	vec3 body = mix(vec3(g.x), vec3(r.x, g.x, b.x), 0.62);
	vec3 halo = vec3(g.y);
	vec3 cool = vivid(rim.rgb, 1.7);
	cool = mix(cool * cool * vec3(0.8, 0.8, 1.15), cool, smoothstep(0.12, 0.7, g.x));
	vec3 sun = vivid(warm.rgb, 1.25);
	vec3 ember = vivid(mix(sun, vec3(1.0, 0.16, 0.12), 0.55), 1.2);
	float zone = smoothstep(0.46, 0.86, fibres(p * 1.7 + lean.w * 3.1));
	float heat = clamp(g.x, 0.0, 1.0);
	vec3 fire = mix(ember, sun, smoothstep(0.12, 0.5, heat));
	vec3 tint = mix(cool, fire, zone * smoothstep(0.03, 0.3, g.x));
	vec3 white = pow(clamp(body / 1.1, 0.0, 1.0), vec3(2.2));
	vec3 lit = tint * body * 1.7 + white * 1.25 + cool * halo * 1.25;
	lit = 1.0 - exp(-lit * mix(1.15, 1.7, wake));
	vec3 rgb = 1.0 - (1.0 - groundColour.rgb) * (1.0 - lit);
	rgb += (hash(floor(px) + lean.w) - 0.5) * 0.02;
	fragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}`;

// GlyphDissolve, with a second picture to cross to (`fade` 0..1) so a reel changes pictures without a second canvas.
const dissolve = `${head}
uniform vec4 box;
uniform vec4 run;
uniform vec4 tune;
uniform float fade;
uniform sampler2D from_;
uniform sampler2D to_;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float gone(vec2 px) {
	vec2 w = run.xy, at = px / box.xy - 0.5;
	float along = abs(w.x) + abs(w.y) > 1.5 ? sqrt(length(pow(max(at * w + 0.5, 0.0), vec2(2.0)))) : dot(at, w) / (abs(w.x) + abs(w.y)) + 0.5;
	float ragged = 0.0;
	if (tune.y > 0.0) { vec2 q = px / 90.0 + tune.w * 17.0; ragged = (noise(q) - 0.5) + 0.5 * (noise(q * 2.7 + 5.3) - 0.5); }
	return clamp((along + ragged * tune.y - run.z) / max(run.w - run.z, 1e-3), 0.0, 1.0);
}
vec4 pick(vec2 uv, float lod) {
	uv = clamp(uv, 0.001, 0.999);
	return mix(textureLod(from_, uv, lod), textureLod(to_, uv, lod), fade);
}
vec4 sharp(vec2 px, float lod) { return pick(px / box.xy, lod); }
void main() {
	vec2 px = vec2(gl_FragCoord.x, box.y - gl_FragCoord.y);
	float g = gone(px);
	vec4 body = sharp(px, g < 0.02 ? 0.0 : 4.5 * smoothstep(0.0, 0.7, g));
	float whole = 1.0 - smoothstep(0.04, 0.62, g);
	vec4 sum = body * whole;
	if (g > 0.03 && tune.z > 0.0) {
		float pitch = box.w;
		for (int i = 0; i < 2; i++) {
			float off = float(i) * 0.5;
			vec2 cell = floor(px / pitch + off), at = (cell + 0.5 - off) * pitch;
			float a = hash(cell + float(i) * 71.0 + tune.w * 13.0), b = hash(cell + 19.7 + float(i) * 37.0);
			float far_ = gone(at);
			float keep = smoothstep(a, a + 0.16, 1.12 * (1.0 - pow(far_, 0.75))) * smoothstep(0.0, 0.2, far_);
			if (keep < 0.01) continue;
			vec4 was = sharp(at - run.xy * pitch * (1.0 + 9.0 * b) * far_, 1.5);
			float light = max(was.r, max(was.g, was.b));
			float r = pitch * mix(0.4, 0.15, far_) * mix(0.7, 1.15, b) * keep * mix(0.75, 1.0, light);
			float dot_ = (1.0 - smoothstep(r - 0.6, r + 0.6, length(px - at))) * keep * tune.z;
			vec4 ink = vec4(min(was.rgb * mix(1.0, 1.22, b), vec3(was.a)), was.a);
			sum = mix(sum, ink, dot_);
		}
	}
	float n = tune.x > 0.0 ? (hash(floor(px) + 3.1) - 0.5) * 0.05 * tune.x * sum.a : 0.0;
	sum.rgb = clamp(sum.rgb + n, 0.0, sum.a);
	fragColor = sum;
}`;

const vertex = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`;

type Uniforms = Record<string, number | number[]>;

let gl: WebGL2RenderingContext | null | undefined;
const programs = new Map<string, WebGLProgram>();
const textures = new WeakMap<HTMLImageElement, WebGLTexture>();

function context(): WebGL2RenderingContext | null {
	if (gl !== undefined) return gl;
	const canvas = document.createElement('canvas');
	gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true });
	if (!gl) return null;
	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	return gl;
}

function program(name: string, source: string): WebGLProgram | null {
	const g = context();
	if (!g) return null;
	const known = programs.get(name);
	if (known) return known;
	const made = g.createProgram()!;
	for (const [type, text] of [[g.VERTEX_SHADER, vertex], [g.FRAGMENT_SHADER, source]] as const) {
		const shader = g.createShader(type)!;
		g.shaderSource(shader, text);
		g.compileShader(shader);
		if (!g.getShaderParameter(shader, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(shader)); return null; }
		g.attachShader(made, shader);
	}
	g.bindAttribLocation(made, 0, 'at');
	g.linkProgram(made);
	if (!g.getProgramParameter(made, g.LINK_STATUS)) return null;
	programs.set(name, made);
	return made;
}

function texture(image: HTMLImageElement): WebGLTexture | null {
	const g = context();
	if (!g || !image.complete || !image.naturalWidth) return null;
	const known = textures.get(image);
	if (known) return known;
	const made = g.createTexture()!;
	g.bindTexture(g.TEXTURE_2D, made);
	g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image);
	g.generateMipmap(g.TEXTURE_2D);
	g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
	g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
	g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
	g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
	textures.set(image, made);
	return made;
}

function draw(target: HTMLCanvasElement, made: WebGLProgram, uniforms: Uniforms, pictures: WebGLTexture[] = []): boolean {
	const g = context();
	const out = target.getContext('2d');
	if (!g || !out) return false;
	const { width, height } = target;
	if (g.canvas.width !== width || g.canvas.height !== height) { g.canvas.width = width; g.canvas.height = height; }
	g.viewport(0, 0, width, height);
	g.useProgram(made);
	g.enableVertexAttribArray(0);
	g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
	for (const [name, value] of Object.entries(uniforms)) {
		const at = g.getUniformLocation(made, name);
		if (typeof value === 'number') g.uniform1f(at, value);
		else g.uniform4fv(at, value);
	}
	['from_', 'to_'].forEach((name, i) => {
		if (!pictures.length) return;
		g.activeTexture(g.TEXTURE0 + i);
		g.bindTexture(g.TEXTURE_2D, pictures[Math.min(i, pictures.length - 1)]);
		g.uniform1i(g.getUniformLocation(made, name), i);
	});
	g.clearColor(0, 0, 0, 0);
	g.clear(g.COLOR_BUFFER_BIT);
	g.drawArrays(g.TRIANGLES, 0, 3);
	out.clearRect(0, 0, width, height);
	out.drawImage(g.canvas as HTMLCanvasElement, 0, 0);
	return true;
}

export const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Size a canvas's buffer to what it covers on screen, at most twice the CSS size. */
export function fit(canvas: HTMLCanvasElement): boolean {
	const scale = Math.min(2, window.devicePixelRatio || 1);
	const width = Math.max(1, Math.round(canvas.clientWidth * scale));
	const height = Math.max(1, Math.round(canvas.clientHeight * scale));
	if (canvas.width === width && canvas.height === height) return false;
	canvas.width = width;
	canvas.height = height;
	return true;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const kinds = ['bloom', 'iris', 'eclipse', 'panes'];

export interface Form {
	kind: string;
	/** 0 at rest, 1 when someone is on it. */
	wake: number;
	/** The pointer, -0.5..0.5 from the middle. */
	lean: [number, number];
	tint: string;
	warmth: string;
	ground: string;
}

/** A family's form on its poster: where and how large the welcome draws it (WelcomePoster.qml). */
export function drawForm(canvas: HTMLCanvasElement, form: Form): boolean {
	const made = program('form', lightForm);
	if (!made) return false;
	const kind = Math.max(0, kinds.indexOf(form.kind));
	const wide = canvas.width > canvas.height * 1.15;
	const centre = wide ? [0.8, 0.66] : [[0.66, 0.76], [0.7, 0.78], [0.72, 0.76], [0.68, 0.75]][kind];
	return draw(canvas, made, {
		box: [canvas.width, canvas.height, 0, 0],
		rim: [...rgb(form.tint), form.wake],
		warm: [...rgb(form.warmth), 1],
		groundColour: [...rgb(form.ground), 1],
		pose: [centre[0], centre[1], [0.74, 0.78, 0.6, 0.64][kind], [0.5, 0, 0, -0.24][kind]],
		lean: [form.lean[0], form.lean[1], kind, kind + 1],
	});
}

export interface Leave {
	/** Degrees: 0 right, 90 down, 180 left, -90 up. */
	way: number;
	start: number;
	end: number;
	/** Crossing from the first picture to the second, 0..1. */
	fade?: number;
}

/** Pictures that leave one way as points of their own colours (GlyphDissolve.qml defaults). */
export function drawLeaving(canvas: HTMLCanvasElement, pictures: HTMLImageElement[], leave: Leave): boolean {
	const made = program('leave', dissolve);
	const loaded = pictures.map(texture);
	if (!made || loaded.some((t) => !t)) return false;
	const angle = (leave.way * Math.PI) / 180;
	const scale = canvas.width / Math.max(1, canvas.clientWidth);
	return draw(canvas, made, {
		box: [canvas.width, canvas.height, 0, 5 * scale],
		run: [Math.cos(angle), Math.sin(angle), leave.start, leave.end],
		tune: [0.5, 0.16, 1, 0.3],
		fade: leave.fade ?? 0,
	}, loaded as WebGLTexture[]);
}

/** The two strongest hues of a real picture, lifted to light tones: what tints its light (LightForm's rim and warmth,
 *  the glow around it). Grey and dark pixels carry no hue; null when the picture has none or is not ready. */
export function lightOf(image: HTMLImageElement): [string, string] | null {
	if (!image.complete || !image.naturalWidth) return null;
	const probe = document.createElement('canvas');
	probe.width = 48;
	probe.height = 27;
	const ink = probe.getContext('2d', { willReadFrequently: true });
	if (!ink) return null;
	ink.drawImage(image, 0, 0, probe.width, probe.height);
	const bins = Array.from({ length: 12 }, () => ({ weight: 0, x: 0, y: 0, s: 0 }));
	const data = ink.getImageData(0, 0, probe.width, probe.height).data;
	for (let i = 0; i < data.length; i += 4) {
		const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
		const max = Math.max(r, g, b), min = Math.min(r, g, b), chroma = max - min;
		if (chroma < 0.12 || max < 0.18) continue;
		const hue = max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
		const bin = bins[Math.floor(hue * 2) % 12], weight = chroma * chroma * max;
		bin.weight += weight;
		bin.x += Math.cos((hue / 6) * 2 * Math.PI) * weight;
		bin.y += Math.sin((hue / 6) * 2 * Math.PI) * weight;
		bin.s += (chroma / max) * weight;
	}
	const ranked = bins.filter((bin) => bin.weight > 0).sort((a, b) => b.weight - a.weight);
	if (!ranked.length) return null;
	// The second hue must differ from the first; a picture with one hue lends it a quieter neighbour.
	const first = ranked[0];
	const second = ranked.find((bin) => bin !== first && apart(angle(bin), angle(first)) > 40 && bin.weight > first.weight * 0.12) ?? first;
	const tone = (bin: typeof first, lightness: number) => hsl(angle(bin), Math.min(0.9, Math.max(0.5, (bin.s / bin.weight) * 1.15)), lightness);
	return [tone(first, 0.64), second === first ? hsl(angle(first) + 30, 0.45, 0.6) : tone(second, 0.6)];
}

const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const angle = (bin: { x: number; y: number }) => ((Math.atan2(bin.y, bin.x) * 180) / Math.PI + 360) % 360;
function hsl(hue: number, saturation: number, lightness: number): string {
	const k = (n: number) => (n + hue / 30) % 12;
	const a = saturation * Math.min(lightness, 1 - lightness);
	const f = (n: number) => lightness - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
	return `#${[f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
}
