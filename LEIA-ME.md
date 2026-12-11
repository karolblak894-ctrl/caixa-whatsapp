# Caixa de entrada + Disparo do WhatsApp

Site com duas abas: **Atendimento** (ver e responder quem respondeu) e **Disparo** (enviar um modelo aprovado
para uma lista). Funciona no celular e no computador. Usa os planos gratuitos do GitHub, Vercel e Upstash.

## Montar (uma vez só)
1. **GitHub**: crie conta em github.com → **New repository** (ex.: caixa-whatsapp). Na página do repositório, clique em
   **uploading an existing file** e arraste TUDO que está dentro da pasta `caixa` (pastas `api` e `lib`,
   `index.html`, `package.json`). Clique em **Commit changes**.
2. **Vercel**: em vercel.com → **Add New → Project** → escolha o repositório → **Deploy**.
3. **Banco**: no projeto, aba **Storage** (ou Marketplace) → **Upstash Redis** → criar (plano gratuito) → conectar ao projeto.
4. **Variáveis** (Settings → Environment Variables):
   - `APP_PASSWORD`  = senha para entrar no site
   - `VERIFY_TOKEN`  = palavra secreta, sem espaços (ex.: ka2026segredo)
   - `WHATSAPP_TOKEN` = o token permanente da sua conta do WhatsApp
   - `PHONE_NUMBER_ID` = 1443883605483385
   - `WABA_ID` = (opcional) aparece na URL do Gerenciador do WhatsApp como `asset_id=`. Com ele, os modelos aprovados
     aparecem num seletor, com pré-visualização. Sem ele, você digita o nome do modelo.
   Depois: **Deployments → ... → Redeploy**.
5. **Meta** (developers.facebook.com → seu app → WhatsApp → Configuração → Webhook → Editar):
   - URL de retorno: `https://SEU-SITE.vercel.app/api/webhook?k=SEU_VERIFY_TOKEN`
   - Token de verificação: o mesmo `VERIFY_TOKEN`
   - Verificar e salvar, e marcar o campo **messages**.
   Só pode haver um webhook por app: este substitui o do painel antigo.

## Usar
**Atendimento**: as conversas atualizam sozinhas. Só dá para responder até 24h depois da última mensagem da
pessoa (regra da Meta). Quem responde **SAIR** (ou toca no botão "Sair") recebe a confirmação e nunca mais recebe disparo.
O botão **Lista SAIR** baixa essa lista em um arquivo.

**Disparo**: escolha o modelo, cole a lista (telefone + nome; aceita o CSV do Gemini/extrator) ou escolha o arquivo,
preencha as variáveis e clique em **Testar** e depois **Enviar**. Fica enviando enquanto a aba estiver aberta.
- Variáveis: título de uma coluna (ex.: `nome`) ou `=texto igual para todos`. Se algum texto tiver vírgula, separe com
  `|`, ex.: `nome|=R$ 29,90 no link`.
- Nomes sem letras viram "amiga". Quem já recebeu aquele modelo é pulado, e quem pediu SAIR nunca recebe.
- Comece com poucos contatos (2 a 20) para ver como as pessoas reagem.

## Se as respostas não aparecerem
Mande uma mensagem do seu celular para o número da API. Se não chegar, confira o passo 5 (URL com `?k=`,
campo **messages** marcado) e se o app da Meta está inscrito na sua conta do WhatsApp.
