const db = require('../database/database');

async function obter() {
  return db.buscarUm('SELECT * FROM loja_configuracoes WHERE id = 1');
}

async function salvar(dados) {
  await db.executar(
    `INSERT INTO loja_configuracoes
      (id, whatsapp, email_contato, endereco, horario, aviso, razao_social, cnpj,
       frete_fixo_centavos, frete_gratis_acima_centavos, aceita_retirada)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       whatsapp = excluded.whatsapp,
       email_contato = excluded.email_contato,
       endereco = excluded.endereco,
       horario = excluded.horario,
       aviso = excluded.aviso,
       razao_social = excluded.razao_social,
       cnpj = excluded.cnpj,
       frete_fixo_centavos = excluded.frete_fixo_centavos,
       frete_gratis_acima_centavos = excluded.frete_gratis_acima_centavos,
       aceita_retirada = excluded.aceita_retirada`,
    [
      dados.whatsapp,
      dados.email_contato,
      dados.endereco,
      dados.horario,
      dados.aviso,
      dados.razao_social,
      dados.cnpj,
      dados.frete_fixo_centavos,
      dados.frete_gratis_acima_centavos,
      dados.aceita_retirada ? 1 : 0,
    ]
  );
  return obter();
}

module.exports = { obter, salvar };
