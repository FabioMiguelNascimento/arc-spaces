# Spaces Sidebar

Extensão de sidebar para Firefox com Spaces de abas. Cada aba continua aberta no navegador; o Space selecionado define quais aparecem na sidebar, sem ativar outra aba. É possível fixar uma aba somente no Space atual ou em todos os Spaces. Crie Spaces com nome, ícone e cor; clique com o botão direito no ícone do rodapé para editar esses detalhes.

Arraste abas para mudar sua ordem, solte uma aba sobre um Space para movê-la e arraste os ícones do rodapé para reordenar os Spaces. Ao soltar uma aba em outro Space, ela encolhe em direção ao ícone antes de sair da lista. Todos os pins podem ser reordenados entre si; essa ordem é salva por Space na sidebar. Arrastar uma aba para o header a fixa no Space atual; arrastar um pinado de volta para a lista o desafixa. Também é possível mover itens com teclado: Espaço para pegar/soltar e setas para posicionar.

A lupa busca abas por título ou URL em todos os Spaces. O menu de uma aba oferece a opção de reabrir a última aba fechada na janela atual. Na versão assinada, a ordem dos pins é associada às abas restauradas mesmo quando o Firefox altera seus IDs.

Atalhos na sidebar: `Ctrl/Cmd+K` busca abas, `Ctrl/Cmd+T` cria uma aba, `Ctrl/Cmd+W` fecha a aba ativa, `Ctrl/Cmd+Shift+T` reabre uma aba fechada e `Alt+←/→` troca de Space. Ações como fechar, mover, fixar, alterar favoritos, duplicar e excluir Space oferecem desfazer por alguns segundos. O editor de um Space também permite exportá-lo individualmente ou fechar todas as suas abas.

## Desenvolvimento

```sh
npm ci
npm run build
npm test
```

Para testar, carregue `dist/manifest.json` em `about:debugging#/runtime/this-firefox`.

A interface oferece português do Brasil, inglês dos EUA e espanhol. Na primeira abertura, ela usa o idioma da interface do Firefox e salva essa escolha em `storage.local`; outros idiomas usam inglês. Os textos do manifesto seguem o idioma do Firefox. Nomes de Spaces e Vaults definidos pelo usuário não são traduzidos.

## Pacotes para assinatura

```sh
npm run package:firefox
```

O comando gera `artifacts/spaces-sidebar-*-unsigned.zip` para envio ao Mozilla Add-ons como extensão **não listada** e `artifacts/spaces-sidebar-*-source.zip` com o código fonte exigido para revisão do bundle. Após a assinatura, instale o XPI recebido em `about:addons` → engrenagem → **Instalar extensão de um arquivo**.

O manifesto de desenvolvimento mantém o ID da instalação temporária para permitir testes sem perder os Spaces atuais. Nesse modo, o Firefox bloqueia o armazenamento da API de sessões; a extensão usa apenas `storage.local`. O ZIP para assinatura recebe um ID permanente, que permite restaurar os Spaces após reiniciar o navegador.

Para migrar os Spaces, ainda na extensão temporária, abra `+` → **Exportar**. Depois de receber o XPI assinado, remova a instalação temporária em `about:debugging`, instale o XPI em `about:addons` e, na nova extensão, abra `+` → **Importar** e selecione o arquivo exportado. Faça isso antes de fechar o navegador para manter a associação com as abas abertas. O código não envia dados para servidores externos.
