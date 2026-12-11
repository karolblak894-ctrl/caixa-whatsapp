const { pipe, auth } = require('../lib/db');
// Lista de quem pediu SAIR
module.exports = async (req, res) => {
  if (!auth(req, res)) return;
  try {
    const [lista] = await pipe([['SMEMBERS', 'optout']]);
    const out = new Set();
    for (const t of lista) {
      out.add(t);
      if (/^55\d{2}[6-9]\d{7}$/.test(t)) out.add(t.slice(0, 4) + '9' + t.slice(4)); // versão com o 9
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.status(200).send('telefone\n' + [...out].join('\n') + '\n');
  } catch (e) { res.status(500).json({ erro: e.message }); }
};
