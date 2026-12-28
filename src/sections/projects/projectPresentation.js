const covers = require.context('../../assets/project-showcase', false, /\.webp$/);

// Presentation only. Localized content and original media live in their existing sources.
const palettes = {
  aarc: ['#14251e', '#a9d7be', 1], // Green accents in the recruitment interface.
  'shahm-law': ['#2b2018', '#e5cbb0', 1], // Amber lights and grayscale architecture.
  kneeguide: ['#151d35', '#b1c5f4', 0.96], // Indigo clinical UI.
  tripsplit: ['#191936', '#c6c4fb', 1], // Indigo form controls.
  'dorina-pro': ['#102530', '#9dd9ed', 1], // Cyan scoreboard elements.
  'student-results': ['#1c1835', '#c7c4ef', 0.94], // Violet page and cool teal lighting.
  terhal: ['#2d1d17', '#efc2a8', 1], // Terracotta accents.
  oqol: ['#312219', '#eac2a5', 0.95], // Copper typography and artwork.
  codeduo: ['#251b36', '#ddbae9', 1], // Magenta accents on violet.
  social: ['#2d1930', '#ebc1e3', 0.97], // Orchid and plum link hub.
};

const artwork = Object.fromEntries(covers.keys().map((key) => {
  const asset = covers(key);
  return [key.slice(2, -5), asset.default || asset];
}));

export function presentProject(project, preview) {
  const [background, color, scale] = palettes[project.slug] ?? ['#171321', '#dbccff', 1];
  return { id: project.slug, title: project.title, background, color, scale,
    image: artwork[project.slug] || preview, preview };
}
