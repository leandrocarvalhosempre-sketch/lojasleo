// Descobre o tipo REAL de um arquivo olhando os primeiros bytes ("assinatura").
// Não confiamos no nome nem no Content-Type, porque o cliente pode mentir.
// Aceitos: imagens JPG, PNG, WebP e vídeo MP4.

// Marcas (brands) de MP4 aceitas. Marcas de fotos HEIC ou áudio M4A ficam de fora.
const MARCAS_MP4 = ['isom', 'iso2', 'iso4', 'iso5', 'iso6', 'mp41', 'mp42', 'avc1', 'dash', 'M4V ', 'MSNV'];

// Devolve { tipo: 'imagem' | 'video', ext: 'jpg' ... } ou null se não for aceito
function detectar(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: começa com FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { tipo: 'imagem', ext: 'jpg' };
  }

  // PNG: assinatura de 8 bytes
  const assinaturaPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.subarray(0, 8).equals(assinaturaPng)) {
    return { tipo: 'imagem', ext: 'png' };
  }

  // WebP: "RIFF" + tamanho + "WEBP"
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { tipo: 'imagem', ext: 'webp' };
  }

  // MP4: "ftyp" na posição 4 e uma marca de vídeo conhecida
  if (buffer.toString('ascii', 4, 8) === 'ftyp') {
    const marca = buffer.toString('ascii', 8, 12);
    if (MARCAS_MP4.includes(marca)) return { tipo: 'video', ext: 'mp4' };
  }

  return null;
}

module.exports = { detectar };
