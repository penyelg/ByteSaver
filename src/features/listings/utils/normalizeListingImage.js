const OUTPUT_WIDTH = 1200;
const OUTPUT_HEIGHT = 900;
const OUTPUT_RATIO = OUTPUT_WIDTH / OUTPUT_HEIGHT;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image could not be opened. Choose a JPEG, PNG, or WebP photo.')); };
    image.src = url;
  });
}

export async function normalizeListingImage(file, cropPosition = { x: 50, y: 50 }) {
  const image = await loadImage(file);
  const imageRatio = image.naturalWidth / image.naturalHeight;
  let sourceX = 0;
  let sourceY = 0;
  let sourceWidth = image.naturalWidth;
  let sourceHeight = image.naturalHeight;

  if (imageRatio > OUTPUT_RATIO) {
    sourceWidth = image.naturalHeight * OUTPUT_RATIO;
    sourceX = (image.naturalWidth - sourceWidth) * (cropPosition.x / 100);
  } else if (imageRatio < OUTPUT_RATIO) {
    sourceHeight = image.naturalWidth / OUTPUT_RATIO;
    sourceY = (image.naturalHeight - sourceHeight) * (cropPosition.y / 100);
  }

  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_WIDTH;
  canvas.height = OUTPUT_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not prepare this photo. Try another image.');
  context.fillStyle = '#f0f2f0';
  context.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob) throw new Error('Your browser could not prepare this photo. Try another image.');
  return new File([blob], 'listing-photo-1200x900.jpg', { type: 'image/jpeg', lastModified: Date.now() });
}

export const LISTING_IMAGE_ASPECT_RATIO = OUTPUT_RATIO;
