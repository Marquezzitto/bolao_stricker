# Bolão Stricker Comercial 2026

Sistema estático de gerenciamento de bolão, com HTML, CSS e JavaScript puro.

## Publicar no GitHub Pages
1. Crie um repositório no GitHub (por exemplo, `bolao-stricker`).
2. Envie `index.html`, `style.css` e `app.js` para a raiz do repositório.
3. Em **Settings > Pages**, escolha **Deploy from a branch**, branch **main**, pasta **/(root)** e salve.
4. Abra o endereço indicado pelo GitHub Pages após a publicação.

## Como usar
- Os 10 nomes iniciais estão cadastrados, todos com pagamento **pendente**.
- Confirme pagamentos na aba Participantes. Altere valores diretamente na tabela.
- Após registrar apostas no portal oficial, cadastre cada jogo na aba Jogos.
- No dia do sorteio, consulte a CAIXA e informe as seis dezenas na aba Sorteio.
- Informe o prêmio efetivamente recebido para calcular a divisão proporcional.
- Exporte um backup JSON sempre que fizer alterações importantes.

## Limitações importantes
- O site **não** aposta na CAIXA, não consulta automaticamente resultados e não é um bolão oficial da CAIXA.
- O `localStorage` é **local por navegador/dispositivo**. O GitHub Pages não sincroniza dados, não possui login nem fornece privacidade de dados editados localmente. Não use esta versão como painel compartilhado em tempo real.
- Apagar dados do navegador pode eliminar as informações. Guarde backups em local seguro.
- Para um sistema multiusuário, conecte um backend (por exemplo, Supabase) com autenticação, políticas de acesso e atualizações em tempo real. Nunca coloque chaves secretas no JavaScript público.
- O saldo exibido é estimado: jogos cadastrados multiplicados pelo preço configurado, não um registro contábil de despesas efetivas.
- O rateio considera apenas participantes marcados como pagos, proporcional ao valor de contribuição. Combine as regras do bolão por escrito antes das apostas.
- Não armazene dados pessoais sensíveis nem comprovantes de Pix no repositório público.
