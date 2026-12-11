const { pipe, auth, enviarModelo } = require('../lib/db');
// POST: envia o modelo para UM contato (a tela chama um por vez). GET: últimos envios.
module.exports = async (req, res) => {
  if (!auth(req, res)) return;
  try {
    if (req.method === 'GET') {
      const [h] = await pipe([['LRANGE', 'envios', -40, -1]]);
      return res.json(h.map(x => JSON.parse(x)).reverse());
    }
    const { tel, nome, modelo, idioma, params, reenviar } = req.body || {};
    const t = String(tel || '').replace(/\D/g, '');
    if (!t || !modelo) return res.status(400).json({ erro: 'Faltou o telefone ou o modelo' });
    const chave = `env:${modelo}:${t}`;
    const [sair, ja] = await pipe([['SISMEMBER', 'optout', t], ['EXISTS', chave]]);
    let status = 'ok', det = '';
    if (sair) { status = 'pulado'; det = 'pediu SAIR'; }
    else if (ja && !reenviar) { status = 'pulado'; det = 'já recebeu este modelo'; }
    else {
      const ps = (params || []).map(String);
      try {
        det = await enviarModelo(t, modelo, idioma || 'pt_BR', ps);
        const msg = { id: det, dir: 'out', t: Date.now(), texto: `[${modelo}] ${ps.join(' · ')}` };
        await pipe([['SET', chave, 1], ['RPUSH', 'msg:' + t, JSON.stringify(msg)], ['LTRIM', 'msg:' + t, -200, -1]]);
      } catch (e) { status = 'falha'; det = e.message; }
    }
    await pipe([['RPUSH', 'envios', JSON.stringify({ t: Date.now(), tel: t, nome: nome || '', modelo, status, det })], ['LTRIM', 'envios', -500, -1]]);
    res.json({ status, det });
  } catch (e) { res.status(500).json({ erro: e.message }); }
};
