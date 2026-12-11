const crypto = require('crypto');
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

async function pipe(cmds) {
  const r = await fetch(URL_ + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('Banco de dados: erro ' + r.status);
  return (await r.json()).map(x => { if (x.error) throw new Error(x.error); return x.result; });
}

function auth(req, res) {
  const a = Buffer.from(String(req.headers['x-senha'] || ''));
  const b = Buffer.from(process.env.APP_PASSWORD || '\0');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ erro: 'Senha incorreta' });
    return false;
  }
  return true;
}

async function graph(body) {
  const base = process.env.GRAPH_BASE || 'https://graph.facebook.com';
  const r = await fetch(`${base}/v21.0/${process.env.PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.WHATSAPP_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || 'Erro ' + r.status);
  return (j.messages && j.messages[0] && j.messages[0].id) || '';
}
const enviarTexto = (tel, texto) => graph({ to: tel, type: 'text', text: { body: texto } });
function enviarModelo(tel, nome, idioma, params) {
  const template = { name: nome, language: { code: idioma } };
  if (params.length) template.components = [{ type: 'body', parameters: params.map(text => ({ type: 'text', text })) }];
  return graph({ to: tel, type: 'template', template });
}

// guarda a mensagem e atualiza a conversa
function guardar(tel, dir, id, texto, nome, ts) {
  const meta = 'meta:' + tel;
  const cmds = [
    ['RPUSH', 'msg:' + tel, JSON.stringify({ id, dir, t: ts, texto })],
    ['LTRIM', 'msg:' + tel, -200, -1],
    ['ZADD', 'convs', ts, tel],
    ['HSET', meta, 'ultima', texto.slice(0, 80), 'ts', ts],
  ];
  if (nome) cmds.push(['HSET', meta, 'nome', nome]);
  if (dir === 'in') cmds.push(['HSET', meta, 'lastIn', ts], ['HINCRBY', meta, 'nao_lidas', 1]);
  return pipe(cmds);
}

function mapa(arr) {
  const m = {};
  for (let i = 0; i < (arr || []).length; i += 2) m[arr[i]] = arr[i + 1];
  return m;
}

module.exports = { pipe, auth, enviarTexto, enviarModelo, guardar, mapa };
