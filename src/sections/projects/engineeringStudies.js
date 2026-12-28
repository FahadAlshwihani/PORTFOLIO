// Public component relationships only. The case study does not describe infrastructure topology.
export const engineeringStudies = {
  aarc: {
    flow: [
      { id: 'client', tech: 'React' },
      { id: 'delivery', tech: 'Linux · Nginx · Gunicorn' },
      { id: 'api', tech: 'Django REST Framework' },
      { id: 'data', tech: 'MySQL' },
    ],
    sections: ['problem', 'responsibilities', 'solution', 'decisions', 'production', 'reliability', 'evidence'],
  },
  'dorina-pro': {
    flow: [{ id: 'client', tech: 'SPA' }, { id: 'rules', tech: 'League · Knockout' }, { id: 'storage', tech: 'localStorage' }],
    sections: ['problem', 'solution', 'decisions', 'production', 'evidence'],
  },
};
