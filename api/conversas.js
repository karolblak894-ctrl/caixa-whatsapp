const { pipe, auth, mapa } = require('../lib/db');
module.exports = async (req, res) => {
  if (!auth(req, res)) return;
  try {
    const [tels] = await pipe([['ZREVRANGE', 'convs', 0, 99]]);
    const metas = tels.length ? await pipe(tels.map(t => ['HGETALL', 'meta:' + t])) : [];
    res.json(tels.map((tel, i) => {
      const m = mapa(metas[i]);
      return { tel, nome: m.nome || '', ultima: m.ultima || '', ts: +m.ts || 0, naoLidas: +m.nao_lidas || 0 };
    }));
  } catch (e) { res.status(500).json({ erro: e.message }); }
};
