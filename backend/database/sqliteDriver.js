// Driver do SQLite: é o único arquivo que "conversa" direto com o sqlite3.
// Ele transforma as funções do sqlite3 (que usam callbacks) em Promises,
// para podermos usar async/await no resto do sistema.
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const config = require('../config');

// Guarda a conexão aberta com o banco
let conexao = null;

// Abre (ou cria) o arquivo do banco e ativa as chaves estrangeiras
function conectar() {
  return new Promise((resolve, reject) => {
    const caminho = path.resolve(__dirname, '..', config.dbArquivo);

    // Garante que a pasta do arquivo existe
    fs.mkdirSync(path.dirname(caminho), { recursive: true });

    conexao = new sqlite3.Database(caminho, (erro) => {
      if (erro) return reject(erro);
      // No SQLite as chaves estrangeiras vêm desligadas: ligamos aqui
      conexao.run('PRAGMA foreign_keys = ON', (erroPragma) => {
        if (erroPragma) return reject(erroPragma);
        resolve();
      });
    });
  });
}

// Executa INSERT, UPDATE, DELETE ou CREATE TABLE.
// Devolve { id: id do último registro criado, alteracoes: linhas afetadas }
function executar(sql, parametros = []) {
  return new Promise((resolve, reject) => {
    // function() normal (não seta) para o "this" do sqlite3 funcionar
    conexao.run(sql, parametros, function (erro) {
      if (erro) return reject(erro);
      resolve({ id: this.lastID, alteracoes: this.changes });
    });
  });
}

// Busca UMA linha (ou undefined se não achar)
function buscarUm(sql, parametros = []) {
  return new Promise((resolve, reject) => {
    conexao.get(sql, parametros, (erro, linha) => {
      if (erro) return reject(erro);
      resolve(linha);
    });
  });
}

// Busca VÁRIAS linhas (lista, vazia se não achar nada)
function buscarTodos(sql, parametros = []) {
  return new Promise((resolve, reject) => {
    conexao.all(sql, parametros, (erro, linhas) => {
      if (erro) return reject(erro);
      resolve(linhas);
    });
  });
}

function fechar() {
  if (!conexao) return Promise.resolve();
  const conexaoAtual = conexao;
  conexao = null;
  return new Promise((resolve, reject) => {
    conexaoAtual.close((erro) => {
      if (erro) return reject(erro);
      resolve();
    });
  });
}

module.exports = { conectar, executar, buscarUm, buscarTodos, fechar };
