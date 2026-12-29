export const automaticMotion = (media, pointer) => media && pointer !== 'mouse';

export function shouldRenderExpertise({ visible, hidden, lost, reduced, dirty, automatic, engaged, moving }) {
  return Boolean(visible && !hidden && !lost && (dirty || (!reduced && (automatic || engaged || moving))));
}
