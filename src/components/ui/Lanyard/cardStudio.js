import {
  CubeUVReflectionMapping, DataTexture, DataUtils, HalfFloatType,
  LinearFilter, LinearSRGBColorSpace, RGBAFormat
} from 'three';
import studio from './studio.json';

// scripts/bake-card-studio.html runs Three's PMREM convolution offline.
// The 16px CubeUV layout has seven adjacent 3x2 face tiles and 32 padding rows.
export function createStudioLight() {
  const light = atob(studio.light);
  const data = new Uint16Array(336 * 64 * 4);
  const one = DataUtils.toHalfFloat(1);
  for (let i = 0; i < light.length; i++) {
    const value = DataUtils.toHalfFloat((light.charCodeAt(i) / 127.5) ** 2);
    data[4 * i] = data[4 * i + 1] = data[4 * i + 2] = value;
    data[4 * i + 3] = one;
  }
  const texture = new DataTexture(data, 336, 64, RGBAFormat, HalfFloatType);
  texture.mapping = CubeUVReflectionMapping;
  texture.colorSpace = LinearSRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Filter ink in its printed (sRGB) space before converting to linear light.
// A small negative LOD bias preserves fine strokes without disabling mipmaps
// or anisotropic sampling as the card turns edge-on.
export function printShader(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    'diffuseColor *= sRGBTransferEOTF(texture2D(map, vMapUv, -0.45));'
  );
}
