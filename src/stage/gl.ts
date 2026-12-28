// The few WebGL2 helpers the stage needs.

export type Uniforms = Record<string, WebGLUniformLocation>;
export interface Program { p: WebGLProgram; u: Uniforms }

export function program(gl: WebGL2RenderingContext, vs: string, fs: string): Program {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`Shader: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`Program: ${gl.getProgramInfoLog(p)}`);
  const u: Uniforms = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name)!; }
  return { p, u };
}

export interface Target { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }

const wide = new WeakMap<WebGL2RenderingContext, boolean>();
/** Whether pictures can hold light brighter than white here. Nearly everything can; the rest gets by without. */
export function canHoldLight(gl: WebGL2RenderingContext) {
  if (!wide.has(gl)) wide.set(gl, !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')));
  return wide.get(gl)!;
}

export function target(gl: WebGL2RenderingContext, w: number, h: number, { light = false, mips = false } = {}): Target {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  if (light && canHoldLight(gl)) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { fb, tex, w, h };
}
/** Copy one picture onto another, stretched to fit. */
export function copyTarget(gl: WebGL2RenderingContext, from: Target, to: Target) {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fb);
  gl.blitFramebuffer(0, 0, from.w, from.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, from.w === to.w && from.h === to.h ? gl.NEAREST : gl.LINEAR);
}
export function dropTarget(gl: WebGL2RenderingContext, t: Target | null) {
  if (t) { gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); }
}

export function imageTexture(gl: WebGL2RenderingContext, img: ImageBitmap, mips: boolean): WebGLTexture {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  // the bitmap is already premultiplied (see loadBitmap)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

export async function loadBitmap(url: string, shrink = 1): Promise<ImageBitmap> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const blob = await res.blob();
  const opts: ImageBitmapOptions = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' };
  if (shrink === 1) return createImageBitmap(blob, opts);
  const full = await createImageBitmap(blob, opts);
  const small = await createImageBitmap(full, { ...opts, resizeWidth: Math.round(full.width * shrink), resizeHeight: Math.round(full.height * shrink), resizeQuality: 'high' });
  full.close();
  return small;
}
