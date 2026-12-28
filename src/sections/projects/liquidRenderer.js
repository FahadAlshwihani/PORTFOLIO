/*! LiquidDrag lens adapted from React Bits (David Haz). See ReactBits-LICENSE.md. */
import { paintAtmosphere } from './liquidAtmosphere';
const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
uniform sampler2D sceneA, sceneB;
uniform float progress, velocity, pointerY, direction;
float bell(float x) { return exp(-x * x); }
vec3 layer(sampler2D tex, vec2 p, float split) {
  vec2 dx = dFdx(p), dy = dFdy(p);
  vec3 c = textureGrad(tex, p, dx, dy).rgb;
  if (split < 0.00005) return c;
  return vec3(textureGrad(tex, p - vec2(split, 0.), dx, dy).r, c.g,
              textureGrad(tex, p + vec2(split, 0.), dx, dy).b);
}
void main() {
  vec2 coordinate = vec2(direction > 0. ? uv.x : 1. - uv.x, uv.y);
  float interior = smoothstep(.04, .18, min(uv.y, 1. - uv.y));
  float amount = interior * smoothstep(0., .18, min(progress, 1. - progress));
  float speed = clamp(velocity, -3., 3.);
  float y = uv.y - pointerY;
  float bow = bell(y * 3.45);
  float curl = cos(uv.y * 6.28 - .45) * .017;
  float edge = 1.125 - 1.25 * progress + amount * (curl + .035 * speed - .185 * tanh(speed * .62) * bow);
  float d = coordinate.x - edge;
  float x = d / (1. + .08 * sin(uv.y * 5.4 - progress * 4.) - .16 * bow);
  float lens = bell(x * (14. + 2. * bow));
  float band = bell(x * 6.2);
  vec2 p = uv;
  p.x += direction * (x * 1.22 * lens - .004 * sin(x * 48.) * band + .012 * speed * band) * amount;
  p.y += (y * .023 * lens + .013 * sin(uv.y * 7.5 + x * 21.) * band) * amount;
  float split = (.004 * lens + .0012 * band) * amount;
  float mixEdge = smoothstep(-.014, .014, d);
  vec3 color;
  if (mixEdge < 1.) color = layer(sceneA, p + vec2(direction * progress * .055, 0.), split);
  if (mixEdge > 0.) {
    vec3 other = layer(sceneB, p + vec2(direction * (progress - 1.) * .055, 0.), split);
    color = mixEdge == 1. ? other : mix(color, other, mixEdge);
  }
  float ridge = x + .023 * cos(uv.y * 6.28) + .008 + .008 * sin(uv.y * 14.);
  float glint = smoothstep(-1.25, 1.25, speed);
  float gleam = .19 * bell(ridge * 63.) + .095 * bell(ridge * 34.);
  gleam += mix(.23, .035, glint) * bell((ridge + .083) * 90.);
  gleam += mix(.052, .223, glint) * bell((ridge - .134) * 92.);
  color += amount * .48 * gleam * (1. - color * .62);
  fragColor = vec4(color, 1.);
}`;

function link(gl) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    if (!shader) { gl.deleteProgram(program); return null; }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export function createLiquidRenderer(canvas) {
  // The last frame remains visible while React installs and decodes the
  // settled artwork. Do not let the compositor discard it between draws.
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const program = link(gl);
  if (!program) return null;
  gl.useProgram(program);
  const uniforms = Object.fromEntries(['sceneA', 'sceneB', 'progress', 'velocity', 'pointerY', 'direction']
    .map(key => [key, gl.getUniformLocation(program, key)]));
  gl.uniform1i(uniforms.sceneA, 0);
  gl.uniform1i(uniforms.sceneB, 1);
  const cache = new Map();
  const buffer = document.createElement('canvas');
  const ctx = buffer.getContext('2d');
  if (!ctx) { gl.deleteProgram(program); return null; }

  function remove(id) {
    gl.deleteTexture(cache.get(id).texture);
    cache.delete(id);
  }

  return {
    has: (id, key) => cache.get(id)?.key === key,
    retain(ids) { for (const id of cache.keys()) if (!ids.includes(id)) remove(id); },
    prepare(slide, image, metrics, key) {
      if (cache.has(slide.id)) remove(slide.id);
      const { width, height, font, fontSize, titleY, titleWidth, titleHeight, imageY, artWidth, artHeight, dir } = metrics;
      buffer.width = canvas.width;
      buffer.height = canvas.height;
      ctx.scale(buffer.width / width, buffer.height / height);
      paintAtmosphere(ctx, width, height, slide.background);
      ctx.fillStyle = slide.color;
      ctx.font = `700 ${fontSize}px ${font}`;
      ctx.direction = dir;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let lines = [slide.title];
      const lineHeight = fontSize * 1.08;
      if (lineHeight * 2 <= titleHeight && ctx.measureText(slide.title).width > titleWidth) {
        const words = slide.title.split(' ');
        let best = Infinity;
        for (let i = 1; i < words.length; i++) {
          const candidate = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
          const longest = Math.max(...candidate.map(line => ctx.measureText(line).width));
          if (longest < best) {
            best = longest;
            lines = candidate;
          }
        }
      }
      lines.forEach((line, i) => ctx.fillText(line, width / 2,
        titleY + (i - (lines.length - 1) / 2) * lineHeight, titleWidth));
      const ratio = Math.min(artWidth / image.width, artHeight / image.height) * slide.scale;
      const w = image.width * ratio, h = image.height * ratio;
      ctx.drawImage(image, (width - w) / 2, imageY - h / 2, w, h);
      const texture = gl.createTexture();
      if (!texture) throw new Error('LiquidDrag texture allocation failed');
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
      cache.set(slide.id, { key, texture });
    },
    draw(a, b, progress, speed, y, direction) {
      if (!cache.has(a) || !cache.has(b) || gl.isContextLost()) return false;
      [a, b].forEach((id, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, cache.get(id).texture);
      });
      gl.uniform1f(uniforms.progress, progress);
      gl.uniform1f(uniforms.velocity, speed);
      gl.uniform1f(uniforms.pointerY, y);
      gl.uniform1f(uniforms.direction, direction);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      for (const id of cache.keys()) remove(id);
      gl.deleteProgram(program);
      buffer.width = buffer.height = 1;
    },
  };
}
