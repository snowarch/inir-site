var e=`#version 300 es
precision highp float;
out vec4 fragColor;
`,t=`${e}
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
}`,n=`${e}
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
}`,r=`#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`,i,a=new Map,o=new WeakMap;function s(){if(i!==void 0)return i;if(i=document.createElement(`canvas`).getContext(`webgl2`,{premultipliedAlpha:!0,antialias:!1,alpha:!0}),!i)return null;let e=i.createBuffer();return i.bindBuffer(i.ARRAY_BUFFER,e),i.bufferData(i.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),i.STATIC_DRAW),i}function c(e,t){let n=s();if(!n)return null;let i=a.get(e);if(i)return i;let o=n.createProgram();for(let[e,i]of[[n.VERTEX_SHADER,r],[n.FRAGMENT_SHADER,t]]){let t=n.createShader(e);if(n.shaderSource(t,i),n.compileShader(t),!n.getShaderParameter(t,n.COMPILE_STATUS))return console.warn(n.getShaderInfoLog(t)),null;n.attachShader(o,t)}return n.bindAttribLocation(o,0,`at`),n.linkProgram(o),n.getProgramParameter(o,n.LINK_STATUS)?(a.set(e,o),o):null}function l(e){let t=s();if(!t||!e.complete||!e.naturalWidth)return null;let n=o.get(e);if(n)return n;let r=t.createTexture();return t.bindTexture(t.TEXTURE_2D,r),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,e),t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),o.set(e,r),r}function u(e,t,n,r=[]){let i=s(),a=e.getContext(`2d`);if(!i||!a)return!1;let{width:o,height:c}=e;(i.canvas.width!==o||i.canvas.height!==c)&&(i.canvas.width=o,i.canvas.height=c),i.viewport(0,0,o,c),i.useProgram(t),i.enableVertexAttribArray(0),i.vertexAttribPointer(0,2,i.FLOAT,!1,0,0);for(let[e,r]of Object.entries(n)){let n=i.getUniformLocation(t,e);typeof r==`number`?i.uniform1f(n,r):i.uniform4fv(n,r)}return[`from_`,`to_`].forEach((e,n)=>{r.length&&(i.activeTexture(i.TEXTURE0+n),i.bindTexture(i.TEXTURE_2D,r[Math.min(n,r.length-1)]),i.uniform1i(i.getUniformLocation(t,e),n))}),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT),i.drawArrays(i.TRIANGLES,0,3),a.clearRect(0,0,o,c),a.drawImage(i.canvas,0,0),!0}var d=()=>!matchMedia(`(prefers-reduced-motion: reduce)`).matches;function f(e){let t=Math.min(2,window.devicePixelRatio||1),n=Math.max(1,Math.round(e.clientWidth*t)),r=Math.max(1,Math.round(e.clientHeight*t));return e.width===n&&e.height===r?!1:(e.width=n,e.height=r,!0)}var p=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255),m=[`bloom`,`iris`,`eclipse`,`panes`];function h(e,n){let r=c(`form`,t);if(!r)return!1;let i=Math.max(0,m.indexOf(n.kind)),a=e.width>e.height*1.15?[.8,.66]:[[.66,.76],[.7,.78],[.72,.76],[.68,.75]][i];return u(e,r,{box:[e.width,e.height,0,0],rim:[...p(n.tint),n.wake],warm:[...p(n.warmth),1],groundColour:[...p(n.ground),1],pose:[a[0],a[1],[.74,.78,.6,.64][i],[.5,0,0,-.24][i]],lean:[n.lean[0],n.lean[1],i,i+1]})}function g(e,t,r){let i=c(`leave`,n),a=t.map(l);if(!i||a.some(e=>!e))return!1;let o=r.way*Math.PI/180,s=e.width/Math.max(1,e.clientWidth);return u(e,i,{box:[e.width,e.height,0,5*s],run:[Math.cos(o),Math.sin(o),r.start,r.end],tune:[.5,.16,1,.3],fade:r.fade??0},a)}function _(e){if(!e.complete||!e.naturalWidth)return null;let t=document.createElement(`canvas`);t.width=48,t.height=27;let n=t.getContext(`2d`,{willReadFrequently:!0});if(!n)return null;n.drawImage(e,0,0,t.width,t.height);let r=Array.from({length:12},()=>({weight:0,x:0,y:0,s:0})),i=n.getImageData(0,0,t.width,t.height).data;for(let e=0;e<i.length;e+=4){let[t,n,a]=[i[e]/255,i[e+1]/255,i[e+2]/255],o=Math.max(t,n,a),s=o-Math.min(t,n,a);if(s<.12||o<.18)continue;let c=o===t?((n-a)/s+6)%6:o===n?(a-t)/s+2:(t-n)/s+4,l=r[Math.floor(c*2)%12],u=s*s*o;l.weight+=u,l.x+=Math.cos(c/6*2*Math.PI)*u,l.y+=Math.sin(c/6*2*Math.PI)*u,l.s+=s/o*u}let a=r.filter(e=>e.weight>0).sort((e,t)=>t.weight-e.weight);if(!a.length)return null;let o=a[0],s=a.find(e=>e!==o&&v(y(e),y(o))>40&&e.weight>o.weight*.12)??o,c=(e,t)=>b(y(e),Math.min(.9,Math.max(.5,e.s/e.weight*1.15)),t);return[c(o,.64),s===o?b(y(o)+30,.45,.6):c(s,.6)]}var v=(e,t)=>Math.min(Math.abs(e-t),360-Math.abs(e-t)),y=e=>(Math.atan2(e.y,e.x)*180/Math.PI+360)%360;function b(e,t,n){let r=t=>(t+e/30)%12,i=t*Math.min(n,1-n),a=e=>n-i*Math.max(-1,Math.min(r(e)-3,9-r(e),1));return`#${[a(0),a(8),a(4)].map(e=>Math.round(e*255).toString(16).padStart(2,`0`)).join(``)}`}var x=(e,t)=>{t&&(e.style.setProperty(`--glow-a`,t[0]),e.style.setProperty(`--glow-b`,t[1]))},S=!d(),C=(e,t)=>new IntersectionObserver((e,n)=>{e.some(e=>e.isIntersecting)&&(n.disconnect(),t())},{rootMargin:`50% 0px`}).observe(e),w=document.querySelector(`[data-reel]`);if(w){let e=[...w.querySelectorAll(`.reel-stage img`)],t=[...w.querySelectorAll(`.reel-bars button`)],n=w.querySelector(`.reel-stage canvas`),r=6e3,i=matchMedia(`(max-width: 900px)`),a=()=>i.matches?{way:-90,start:.8,end:1.02}:{way:180,start:.7,end:1.02},o=w.querySelector(`.reel-toggle`),s=matchMedia(`(prefers-reduced-motion: reduce)`),c=0,l=0,u=0,d=0,p=!1,m=!1,h=s.matches,v=!1,y=()=>m&&!document.hidden;w.style.setProperty(`--reel`,`${r}ms`);let b=(t,r=t,i=0)=>{f(n),v=g(n,[e[t],e[r]],{...a(),fade:i}),w.classList.toggle(`lit`,v)},S=async(t,n)=>{let r=++d;if(cancelAnimationFrame(u),!y())return;try{await e[n].decode()}catch{return}if(d!==r||!y())return;if(x(w,_(e[n])),!v||t===n||s.matches){b(n);return}let i=performance.now(),a=e=>{let r=Math.min(1,Math.max(0,e-i)/900);b(t,n,1-(1-r)**3),r<1&&(u=requestAnimationFrame(a))};u=requestAnimationFrame(a)},C=()=>{clearTimeout(l);let n=h||p||!y();w.classList.toggle(`paused`,n),o.classList.toggle(`stopped`,h),o.title=h?`Play slideshow`:`Pause slideshow`,o.setAttribute(`aria-label`,o.title),n||(e[(c+1)%e.length].loading=`eager`,t[c].classList.remove(`on`),t[c].offsetWidth,t[c].classList.add(`on`),l=window.setTimeout(()=>T((c+1)%e.length),r))},T=n=>{let r=c;c=n,t.forEach((t,r)=>{t.classList.toggle(`on`,r===n),t.setAttribute(`aria-current`,String(r===n)),e[r].classList.toggle(`on`,r===n)}),S(r,n),C()};t.forEach((e,t)=>e.addEventListener(`click`,()=>T(t))),o.addEventListener(`click`,()=>{h=!h,C()}),w.addEventListener(`focusin`,e=>{e.target.matches(`:focus-visible`)&&(h=!0,C())}),w.addEventListener(`mouseenter`,()=>{p=!0,C()}),w.addEventListener(`mouseleave`,()=>{p=!1,C()}),document.addEventListener(`visibilitychange`,()=>T(c)),s.addEventListener(`change`,e=>{e.matches&&(h=!0,T(c))}),new IntersectionObserver(([e])=>{m=e.isIntersecting,T(c)}).observe(w),new ResizeObserver(()=>{v&&y()&&f(n)&&b(c)}).observe(n),T(0)}var T=document.querySelector(`[data-looks]`);if(T){let e=[...T.querySelectorAll(`.poster`)],t=[...T.querySelectorAll(`.desk-pic img`)],n=[...T.querySelectorAll(`.legend`)],r=e.map(()=>({wake:0,goal:0,lean:[0,0],frame:0,tint:`#6f8dff`,warmth:`#9aa5c0`})),i=T.querySelector(`.desk`),a=0,o=!1,s=t=>{let n=e[t],i=r[t],a=n.querySelector(`canvas`);f(a),n.classList.toggle(`lit`,h(a,{kind:n.dataset.art,wake:i.wake,lean:i.lean,tint:i.tint,warmth:i.warmth,ground:`#050507`}))},c=(e,t)=>{let n=r[e];if(n.goal=t,cancelAnimationFrame(n.frame),S||!o){n.wake=t,t||(n.lean=[0,0]),o&&s(e);return}let i=n.wake,a=performance.now(),c=t>i?320:460,l=r=>{let o=Math.min(1,(r-a)/c);n.wake=i+(t-i)*(1-(1-o)**3),t||(n.lean=[n.lean[0]*(1-o),n.lean[1]*(1-o)]),s(e),o<1&&(n.frame=requestAnimationFrame(l))};n.frame=requestAnimationFrame(l)},l=o=>{o!==a&&(e[a].setAttribute(`aria-pressed`,`false`),t[a].classList.remove(`on`),t[a].setAttribute(`aria-hidden`,`true`),n[a].hidden=!0,e[o].setAttribute(`aria-pressed`,`true`),t[o].classList.add(`on`),t[o].removeAttribute(`aria-hidden`),n[o].hidden=!1,a=o,x(i,[r[o].tint,r[o].warmth]))};e.forEach((e,t)=>{e.addEventListener(`click`,()=>l(t)),e.addEventListener(`focus`,()=>l(t)),e.addEventListener(`pointerenter`,()=>{l(t),c(t,1)}),e.addEventListener(`pointerleave`,()=>c(t,0)),e.addEventListener(`pointermove`,n=>{if(S||!o)return;let i=e.getBoundingClientRect();r[t].lean=[(n.clientX-i.left)/i.width-.5,(n.clientY-i.top)/i.height-.5],r[t].wake===r[t].goal&&s(t)})}),C(T,()=>{o=!0,e.forEach((e,t)=>s(t)),t.forEach((e,t)=>{e.loading=`eager`,e.decode().catch(()=>{}).then(()=>{let n=_(e);n&&([r[t].tint,r[t].warmth]=n,s(t),t===a&&x(i,n))})})});let u=0;new ResizeObserver(()=>{o&&(cancelAnimationFrame(u),u=requestAnimationFrame(()=>e.forEach((e,t)=>s(t))))}).observe(T.querySelector(`.posters`))}var E=document.querySelector(`[data-inside]`);if(E){let e=[...E.querySelectorAll(`li`)],t=[...E.querySelectorAll(`.stage img`)],n=0,r=r=>{r!==n&&(e[n].classList.remove(`on`),t[n].classList.remove(`on`),t[n].setAttribute(`aria-hidden`,`true`),e[r].classList.add(`on`),t[r].classList.add(`on`),t[r].removeAttribute(`aria-hidden`),n=r)};e.forEach((e,t)=>{e.addEventListener(`pointerenter`,()=>r(t)),e.addEventListener(`focusin`,()=>r(t))}),C(E,()=>t.forEach(e=>e.loading=`eager`))}