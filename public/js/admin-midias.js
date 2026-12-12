// admin-midias.js - fotos e vídeo do produto no painel: conferir antes de enviar,
// enviar para o servidor e mostrar a galeria com botão de remover.
// Depende de api.js e utilidades.js.

// Mesmos limites de backend/config/midia.js (o servidor confere de novo, por segurança)
const LIMITES_MIDIA = {
  maxImagens: 5,
  maxImagemMB: 5,
  maxVideoMB: 50,
  videoMinSegundos: 10,
  videoMaxSegundos: 60,
};
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];

// Descobre a duração do vídeo (em segundos) usando o próprio navegador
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
      reject(new Error('Não foi possível ler o vídeo. Use um MP4 válido (H.264).'));
    };
    video.src = url;
  });
}

// Confere os arquivos escolhidos ANTES de enviar. Devolve a mensagem de erro, ou null se estiver tudo certo.
//  imagens/video: arquivos novos escolhidos | jaImagens/jaVideo: o que o produto já tem | visivel: checkbox
async function validarSelecao({ imagens, video, jaImagens, jaVideo, visivel }) {
  for (const imagem of imagens) {
    if (!TIPOS_IMAGEM.includes(imagem.type)) {
      return imagem.name + ': use imagem JPG, PNG ou WebP';
    }
    if (imagem.size > LIMITES_MIDIA.maxImagemMB * 1024 * 1024) {
      return imagem.name + ': cada imagem pode ter no máximo ' + LIMITES_MIDIA.maxImagemMB + ' MB';
    }
  }

  const totalImagens = jaImagens + imagens.length;
  if (totalImagens > LIMITES_MIDIA.maxImagens) {
    return 'Máximo de ' + LIMITES_MIDIA.maxImagens + ' imagens por produto (já tem ' + jaImagens + ')';
  }
  if (visivel && totalImagens === 0) {
    return 'Adicione pelo menos 1 imagem para deixar o produto visível na loja';
  }

  if (video) {
    if (jaVideo) return 'Este produto já tem um vídeo. Remova o atual para enviar outro.';
    if (video.type !== 'video/mp4') return 'O vídeo precisa ser MP4';
    if (video.size > LIMITES_MIDIA.maxVideoMB * 1024 * 1024) {
      return 'O vídeo pode ter no máximo ' + LIMITES_MIDIA.maxVideoMB + ' MB';
    }
    const segundos = await lerDuracaoVideo(video);
    if (segundos < LIMITES_MIDIA.videoMinSegundos || segundos > LIMITES_MIDIA.videoMaxSegundos) {
      return (
        'O vídeo precisa ter entre ' + LIMITES_MIDIA.videoMinSegundos + ' e ' +
        LIMITES_MIDIA.videoMaxSegundos + ' segundos (o seu tem ' + Math.round(segundos) + ' s)'
      );
    }
  }
  return null;
}

// Envia os arquivos para o servidor, um de cada vez (imagens primeiro, depois o vídeo)
async function enviarArquivos(produtoId, imagens, video) {
  const fila = video ? [...imagens, video] : imagens;
  for (const arquivo of fila) {
    try {
      const local =
        location.hostname === 'localhost' ||
        location.hostname === '127.0.0.1' ||
        location.hostname === '[::1]';

      if (local) {
        await apiEnviarArquivo('/produtos/' + produtoId + '/midias', arquivo);
        continue;
      }

      if (typeof window.uploadProductMedia !== 'function') {
        await import('/js/blob-upload.js');
      }
      if (typeof window.uploadProductMedia !== 'function') {
        throw new Error('O upload Vercel Blob não foi carregado. Refaça o build do projeto.');
      }

      const midia = await window.uploadProductMedia(
        produtoId,
        arquivo,
        localStorage.getItem('leoagents_token')
      );
      await api('POST', '/produtos/' + produtoId + '/midias/blob', midia);
    } catch (erro) {
      throw new Error(arquivo.name + ': ' + erro.message);
    }
  }
}

// Mostra as mídias que o produto já tem, cada uma com botão "Remover"
function desenharGaleriaAdmin(container, midias, aoRemover) {
  container.replaceChildren();

  midias.forEach((midia) => {
    const item = criarElemento('div', 'text-center');

    let miniatura;
    if (midia.tipo === 'video') {
      miniatura = criarElemento('video', 'miniatura');
      miniatura.src = midia.url;
      miniatura.preload = 'metadata';
      miniatura.muted = true;
    } else {
      miniatura = criarElemento('img', 'miniatura');
      miniatura.src = midia.url;
      miniatura.alt = 'Imagem do produto';
    }

    item.append(
      miniatura,
      criarElemento('div', 'small text-muted', midia.tipo === 'video' ? 'Vídeo' : 'Imagem'),
      criarBotao('Remover', 'btn-outline-danger py-0', () => aoRemover(midia))
    );
    container.appendChild(item);
  });
}
