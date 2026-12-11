const { pipe, auth, enviarTexto, guardar } = require('../lib/db');
module.exports = async (req, res) => {
  if (!auth(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST' });
  try {
    const tel = String((req.body || {}).tel || '').replace(/\D/g, '');
    const texto = String((req.body || {}).texto || '').trim();
    if (!tel || !texto) return res.status(400).json({ erro: 'Faltou o número ou o texto' });
    const [lastIn, sair] = await pipe([['HGET', 'meta:' + tel, 'lastIn'], ['SISMEMBER', 'optout', tel]]);
    if (sair) return res.status(400).json({ erro: 'Essa pessoa pediu SAIR. Não envie mais mensagens.' });
    if (!lastIn || Date.now() - Number(lastIn) > 24 * 3600 * 1000)
      return res.status(400).json({ erro: 'Passaram 24h desde a última mensagem dela. Só dá para enviar um modelo aprovado.' });
    const id = await enviarTexto(tel, texto);
    await guardar(tel, 'out', id, texto, null, Date.now());
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
};
