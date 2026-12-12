import { upload } from '@vercel/blob/client';

const extensoes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
};

function lerDuracaoVideo(arquivo) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(arquivo);
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(video.duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível ler a duração do vídeo.'));
    };
    video.src = url;
  });
}

window.uploadProductMedia = async (productId, arquivo, token) => {
  const extensao = extensoes[arquivo.type];
  if (!extensao) throw new Error('Formato de mídia não aceito');

  const duracao =
    arquivo.type === 'video/mp4' ? await lerDuracaoVideo(arquivo) : null;
  const pathname =
    `products/${productId}/${window.crypto.randomUUID()}.${extensao}`;
  const payload = {
    productId: Number(productId),
    contentType: arquivo.type,
    size: arquivo.size,
    duration: duracao,
  };
  const blob = await upload(pathname, arquivo, {
    access: 'public',
    handleUploadUrl: `/api/produtos/${productId}/midias/upload-token`,
    contentType: arquivo.type,
    clientPayload: JSON.stringify(payload),
    headers: { Authorization: `Bearer ${token}` },
    multipart: arquivo.size > 5 * 1024 * 1024,
  });

  return {
    productId: Number(productId),
    url: blob.url,
    pathname: blob.pathname,
    contentType: blob.contentType,
    size: arquivo.size,
    duration: duracao,
  };
};
