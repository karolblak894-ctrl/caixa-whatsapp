const { pipe, enviarTexto, guardar } = require('../lib/db');
const SAIR = /^\s*(sair|parar|stop|cancelar|descadastrar)\s*[.!]*\s*$/i;

function textoDe(m) {
  if (m.type === 'text') return m.text.body;
  if (m.type === 'button') return m.button.text;
  if (m.type === 'interactive') {
    const i = m.interactive || {};
    return (i.button_reply || i.list_reply || {}).title || '[resposta]';
  }
  const nomes = { image: 'imagem', audio: 'áudio', video: 'vídeo', document: 'documento', sticker: 'figurinha', location: 'localização', contacts: 'contato' };
  return '[' + (nomes[m.type] || m.type) + ' - não exibido aqui]';
}

module.exports = async (req, res) => {
  const q = req.query || {};
  if (req.method === 'GET') {  // verificação feita pela Meta ao cadastrar o webhook
    const ok = q['hub.mode'] === 'subscribe' && q['hub.verify_token'] === process.env.VERIFY_TOKEN;
    return ok ? res.status(200).send(q['hub.challenge']) : res.status(403).send('negado');
  }
  if (!process.env.VERIFY_TOKEN || q.k !== process.env.VERIFY_TOKEN) return res.status(403).send('negado');
  try {
    for (const e of (req.body && req.body.entry) || []) {
      for (const c of e.changes || []) {
        const v = c.value || {};
        const nomes = {};
        (v.contacts || []).forEach(x => { nomes[x.wa_id] = x.profile && x.profile.name; });
        for (const m of v.messages || []) {
          const [visto] = await pipe([['EXISTS', 'seen:' + m.id]]);
          if (visto) continue;
          const txt = textoDe(m);
          await guardar(m.from, 'in', m.id, txt, nomes[m.from], Number(m.timestamp) * 1000);
          if (SAIR.test(txt)) {
            await pipe([['SADD', 'optout', m.from]]);
            const resp = 'Pronto, você não receberá mais mensagens nossas.';
            try {
              const id = await enviarTexto(m.from, resp);
              await guardar(m.from, 'out', id, resp, null, Date.now());
            } catch (_) {}
          }
          await pipe([['SET', 'seen:' + m.id, 1, 'EX', 86400]]);
        }
      }
    }
    res.status(200).send('ok');
  } catch (err) {
    console.error(err);
    res.status(500).send('erro');  // a Meta tenta de novo
  }
};
