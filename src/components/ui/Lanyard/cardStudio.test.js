import { CubeUVReflectionMapping, DataUtils, LinearFilter, REVISION, ShaderLib } from 'three';
import { createStudioLight, printShader } from './cardStudio';
import bake from './studio.json';

test('the neutral studio covers the seven CubeUV roughness levels without a runtime convolution', () => {
  expect(bake.revision).toBe(REVISION);
  const texture = createStudioLight();
  expect(texture.mapping).toBe(CubeUVReflectionMapping);
  expect(texture.minFilter).toBe(LinearFilter);
  expect(texture.generateMipmaps).toBe(false);
  const { data, width, height } = texture.image;
  expect([width, height]).toEqual([336, 64]);
  expect(data.byteLength).toBe(172032);
  for (let level = 0; level < 7; level++) {
    const samples = [];
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 48; x++) {
        const i = (y * width + 48 * level + x) * 4;
        samples.push(DataUtils.fromHalfFloat(data[i]));
      }
    }
    expect(Math.min(...samples)).toBeGreaterThan(0);
    expect(Math.max(...samples)).toBeGreaterThan(Math.min(...samples));
  }
  texture.dispose();
});

test('the installed physical shader samples the satin artwork once and linearizes before lighting', () => {
  const shader = { fragmentShader: ShaderLib.physical.fragmentShader };
  printShader(shader);
  expect(shader.fragmentShader).not.toContain('#include <map_fragment>');
  expect(shader.fragmentShader.match(/sRGBTransferEOTF\(texture2D\(map,/g)).toHaveLength(1);
  expect(shader.fragmentShader.indexOf('sRGBTransferEOTF')).toBeLessThan(shader.fragmentShader.indexOf('#include <lights_fragment_begin>'));
});
