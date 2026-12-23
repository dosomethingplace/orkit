# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <strong>Português</strong>
</p>

<h3 align="center">Automatize tudo. Passe o dia inteiro olhando.</h3>

Veja qual agente precisa de você. Cada agente é uma orca que sobe à superfície quando espera por você e dorme quando termina.

**O Pod só observa. Não altera nada.** Ele lê os nomes e o status do seu espaço de trabalho e dos seus agentes, incluindo os títulos dos chats. Nunca lê arquivos nem conversas, não envia nada para fora e não inicia nem controla agentes.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/cover.png"><img src="https://raw.githubusercontent.com/dosomethingplace/orkit/main/assets/pod.webp" width="1600" alt="Orkit Pod em Deep e Salt. Uma orca espera na superfície cercada por ondas laranja, outras nadam e duas dormem em bolhas."></picture>

[Instalar o Pod](https://orca.dev/plugins/dosomethingplace.orkit-pod?catalog=community)

Cada agente do espaço de trabalho atual é uma orca. Basta olhar para o mar para saber quem está trabalhando e quem espera por você. O Pod mostra todos os agentes que o Orca informa, incluindo Claude Code, Codex e Gemini.

| No mar | O que significa |
| --- | --- |
| Vai nadando com o grupo | **Em andamento**. As orcas novas chegam pela esquerda. |
| **?** na superfície e ondas laranja | É a sua vez: **Aguardando resposta** ou **Aguardando confirmação**. |
| **!** na superfície | O Orca informou que algo deu errado: **Falha**. |
| Some aos poucos entre duas ondas verde-menta | Acabou de terminar. |
| Dorme em uma bolha | Está em **Concluídas**. Sai nadando quando o trabalho recomeça. |

O Pod só percebe falhas enquanto o painel está aberto.

Passe o cursor sobre uma orca para ver o nome, a personalidade e a tarefa atual. Clique nela para encontrar essa tarefa na lista. Um chat sem título aparece com o nome da sua orca. A pausa só interrompe a animação: a lista continua sendo atualizada. Se o sistema reduz movimentos, o Pod abre em pausa e lembra o que você escolher.

A mesma sessão sempre traz de volta a mesma orca, até em outro terminal. A lista segue o tema do Orca e está disponível nos seis idiomas acima.

As barbatanas ao lado da raridade mostram o quanto uma orca é rara: nenhuma se for comum, uma se for incomum, duas se for rara, três se for épica e quatro se for lendária. As orcas épicas e lendárias fazem uma breve entrada, uma única vez.

O caderno no cabeçalho abre o **Diário de bordo**, com 17 tipos de orcas para conhecer. Cada um guarda a primeira que você encontrou. O Pod se lembra delas só neste computador e, se você remover o Pod, elas são apagadas.

Abra o **Orkit Pod** na barra lateral direita. Requer o Orca 1.4.313 ou posterior. O Pod roda em um painel isolado, onde o Orca bloqueia o acesso à rede, e só tem permissão para ler o espaço de trabalho e o status dos agentes. Os títulos dos chats vêm do Orca e podem conter palavras da sua conversa.

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.pt-BR.md) · [Instalação](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [Permissões](orca-plugin.json)
