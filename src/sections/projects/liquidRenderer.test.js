import { createLiquidRenderer } from './liquidRenderer';

test('falls back when WebGL2 cannot be created', () => {
  const getContext = jest.fn(() => null);
  expect(createLiquidRenderer({ getContext })).toBeNull();
  expect(getContext).toHaveBeenCalledWith('webgl2', expect.objectContaining({ antialias: false }));
});

test('evicts stale textures and releases the program and remaining textures', () => {
  const program = {};
  const gl = {
    createProgram: () => program, createShader: () => ({}), shaderSource: jest.fn(),
    compileShader: jest.fn(), attachShader: jest.fn(), deleteShader: jest.fn(), linkProgram: jest.fn(),
    getProgramParameter: () => true, useProgram: jest.fn(), getUniformLocation: () => ({}), uniform1i: jest.fn(),
    createTexture: () => ({}), bindTexture: jest.fn(), texParameteri: jest.fn(), texImage2D: jest.fn(),
    deleteTexture: jest.fn(), deleteProgram: jest.fn(),
  };
  const ctx = { scale: jest.fn(), fillRect: jest.fn(), fillText: jest.fn(), drawImage: jest.fn() };
  const spy = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
  try {
    const renderer = createLiquidRenderer({ width: 320, height: 440, getContext: () => gl });
    const metrics = { width: 320, height: 440, font: 'serif', fontSize: 48, titleY: 150, imageY: 220, artSize: 280, dir: 'rtl' };
    for (const id of ['aarc', 'shahm-law', 'kneeguide']) {
      renderer.prepare({ id, title: id, background: '#000', color: '#fff', scale: 1 }, { width: 300, height: 300 }, metrics, 'one');
    }
    expect(ctx.direction).toBe('rtl');
    renderer.retain(['aarc']);
    expect(gl.deleteTexture).toHaveBeenCalledTimes(2);
    expect(renderer.has('shahm-law', 'one')).toBe(false);
    renderer.dispose();
    expect(gl.deleteTexture).toHaveBeenCalledTimes(3);
    expect(gl.deleteProgram).toHaveBeenCalledWith(program);
  } finally {
    spy.mockRestore();
  }
});
