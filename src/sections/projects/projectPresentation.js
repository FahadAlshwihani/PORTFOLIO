const covers = require.context('../../assets/project-showcase', false, /\.webp$/);

// Presentation only. Localized content and original media live in their existing sources.
const palettes = {
  aarc: ['#14251e', '#a9d7be'],
  'shahm-law': ['#2b2018', '#e5cbb0'],
  kneeguide: ['#151d35', '#b1c5f4'],
  tripsplit: ['#191936', '#c6c4fb'],
  'dorina-pro': ['#102530', '#9dd9ed'],
  'student-results': ['#1c1835', '#c7c4ef'],
  terhal: ['#2d1d17', '#efc2a8'],
  oqol: ['#312219', '#eac2a5'],
  codeduo: ['#251b36', '#ddbae9'],
  social: ['#2d1930', '#ebc1e3'],
};

const artwork = Object.fromEntries(covers.keys().map((key) => {
  const asset = covers(key);
  return [key.slice(2, -5), asset.default || asset];
}));

export function presentProject(project, preview) {
  const [background, color] = palettes[project.slug] ?? ['#171321', '#dbccff'];
  return { id: project.slug, title: project.title, background, color,
    image: artwork[project.slug] || preview, preview };
}
