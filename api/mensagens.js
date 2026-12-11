const { pipe, auth, mapa } = require('../lib/db');
module.exports = async (req, res) => {
  if (!auth(req, res)) return;
  try {
    const tel = String((req.query || {}).tel || '').replace(/\D/g, '');
    const [msgs, meta, , sair] = await pipe([
      ['LRANGE', 'msg:' + tel, -100, -1],
      ['HGETALL', 'meta:' + tel],
      ['HSET', 'meta:' + tel, 'nao_lidas', 0],
      ['SISMEMBER', 'optout', tel],
    ]);
    const m = mapa(meta);
    res.json({
      msgs: msgs.map(x => JSON.parse(x)),
      nome: m.nome || '',
      aberta: !!m.lastIn && Date.now() - Number(m.lastIn) < 24 * 3600 * 1000,
      sair: !!sair,
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
};
