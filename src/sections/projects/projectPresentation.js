const covers = require.context('../../assets/project-showcase', false, /\.webp$/);

// Presentation only. Localized content and original media live in their existing sources.
const palettes = {
  aarc: ['#0c202d', '#87c5e6', 1],
  'shahm-law': ['#251b16', '#e3c5a0', 1],
  kneeguide: ['#112824', '#8ce2d3', 0.96],
  tripsplit: ['#12291f', '#a0e7b8', 1],
  'dorina-pro': ['#1e2814', '#cee695', 1],
  'student-results': ['#271b33', '#d8b4ef', 0.94],
  terhal: ['#302019', '#f1b894', 1],
  oqol: ['#142629', '#a3ded2', 0.95],
  codeduo: ['#1d1b30', '#b8aefc', 1],
  social: ['#261939', '#d2bafa', 0.97],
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
