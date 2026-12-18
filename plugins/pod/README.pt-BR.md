# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <strong>Português</strong>
</p>

<h3 align="center">Automatize tudo. Passe o dia inteiro olhando.</h3>

![Agentes agrupados por status](images/cover.png)

Cada agente tem um companheiro em pixel art. Selecione um para ver o nome, a personalidade e os acessórios. Com o mesmo ID de sessão, o companheiro volta até em outro terminal. Se não houver ID de sessão, o Pod usa o ID do terminal ou, em último caso, a posição na lista.

Cada golfinho representa um agente. Selecione um golfinho ou uma tarefa para ver os detalhes. Na superfície, **?** indica que o agente aguarda uma resposta e **!** indica um bloqueio ou uma falha informada pelo Orca. Ao concluir uma tarefa, o golfinho salta. Você pode pausar a animação sem interromper os agentes.

Abra o **Orkit Pod** na barra lateral do Orca. O espaço de trabalho ativo aparece no topo. Os agentes em espera ou bloqueados aparecem primeiro, seguidos pelos que estão trabalhando e pelos que já terminaram. O tempo indica há quanto tempo o agente está no estado atual ou quando terminou. Se não houver título, o Pod mostra o provedor e a posição na lista.

- Em **New agent**, escolha Codex, Claude Code ou Gemini. Se quiser, escreva uma tarefa e clique em **Start** para iniciar o agente em um terminal em segundo plano. Configure a CLI correspondente no Orca antes de começar.
- **Recent** mostra as sessões compatíveis entre os dez registros mais recentes do espaço de trabalho. Ao clicar em **Resume**, o Pod verifica novamente o espaço e a sessão antes de abrir um terminal. Sessões em execução permanecem no terminal original.

O Pod requer o Orca 1.4.313 ou posterior. O [processo do Node.js](src/worker.ts) é executado com as permissões da sua conta local. O Pod solicita acesso ao espaço de trabalho, ao status dos agentes e ao histórico de sessões, além de permissão para iniciar agentes. O título da sessão pode incluir o início da sua instrução. O Pod só consulta o histórico ao usar Recent ou Resume e não armazena instruções nem dados de sessão.

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.pt-BR.md) · [Instalação](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [Permissões](orca-plugin.json)
