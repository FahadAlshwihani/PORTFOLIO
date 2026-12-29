import atlasUrl from '../../assets/avatar/avatar-face.webp';

let request;
export function loadAvatar() {
  if (!request) {
    request = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Avatar face atlas could not be loaded'));
      image.src = atlasUrl;
    }).catch(error => { request = undefined; throw error; });
  }
  return request;
}
