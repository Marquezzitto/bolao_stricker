# Bolão Stricker Comercial 2026 - Firebase + GitHub Pages

## Publicação
1. Faça backup dos dados do site antigo (Configurações > Exportar backup JSON) **antes de substituir os arquivos**.
2. No GitHub, repositório `bolao_stricker`, substitua `index.html`, `style.css`, `app.js` e adicione `firebase.js` na raiz. O `README.md` é opcional.
3. No Firebase > Firestore > Regras, confira se as regras publicadas são iguais às do arquivo `firestore.rules`. **Não** é necessário publicar `firestore.rules` no GitHub para o site funcionar; ele é uma cópia de referência.
4. Confirme em Firebase Authentication > Configurações > Domínios autorizados que `marquezzitto.github.io` está autorizado.
5. Abra `https://marquezzitto.github.io/bolao_stricker/` e clique em **Entrar como administrador**. Entre com o e-mail e a senha cadastrados no Firebase Authentication.
6. No primeiro login, se o banco estiver vazio, o app cria 10 participantes com pagamentos pendentes. Se houver backup anterior, importe-o na aba Administração.
7. Abra o mesmo link em outro navegador sem login: ele terá acesso apenas aos jogos, totais agregados e resultado, atualizados em tempo real.

## Arquitetura e privacidade
- `administracao/bolao`: dados completos, inclusive nomes e contribuições individuais. Leitura e escrita restritas ao UID de administrador nas regras do Firestore.
- `publico/bolao`: contagem de participantes, total pago, jogos, recibos identificadores, resultado e prêmio. Leitura pública, escrita só do administrador.
- **Não publique comprovantes Pix, CPF, telefone, senha, backups ou dados privados no GitHub.** Identificadores de recibo e dezenas cadastradas são públicos.
- O arquivo `firebase.js` contém apenas a configuração pública do aplicativo Web, não credenciais de administrador.
- Os resultados são inseridos manualmente após consulta à CAIXA. O sistema não realiza apostas nem verifica automaticamente os resultados na CAIXA.
- O saldo é uma estimativa a partir dos jogos cadastrados, não uma conciliação bancária.
- Se o projeto Firebase estiver indisponível ou fora das cotas gratuitas, o painel pode parar de atualizar.

## Testes de aceitação
1. Entre como administrador e adicione um participante; confirme que o total público muda no outro navegador.
2. Marque pagamento e confirme que o valor agregado muda, sem revelar o valor individual ao público.
3. Cadastre seis dezenas e confirme que aparecem no outro navegador.
4. Insira seis dezenas de resultado e confira os acertos.
5. Saia do login e verifique que botões de edição somem; tentar escrever diretamente no Firestore sem login deve ser negado pelas regras.
6. Exporte um backup JSON e guarde-o fora do repositório.

## Observações
- Esta é uma versão de validação para um único administrador. Alterações concorrentes feitas pelo mesmo administrador em várias abas podem sobrescrever dados; evite editar em duas abas simultaneamente.
- Os dez nomes iniciais não têm pagamento confirmado.
- Para dados já cadastrados no navegador antigo, importe o backup JSON após entrar como administrador.

## Jogos em rascunho
- Cadastre um jogo antes de apostar, com as seis dezenas e o participante que as escolheu.
- Use **Editar jogo** para mudar dezenas, autor, comprovante ou situação.
- **Rascunho** não é uma aposta oficial. Só marque **Registrado na CAIXA** depois de efetivamente apostar.
- O saldo estimado desconta apenas jogos marcados como registrados.
- Jogos antigos sem campo de situação são tratados como rascunho, por segurança. Confira-os individualmente.
