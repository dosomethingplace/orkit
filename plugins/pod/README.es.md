# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <strong>Español</strong> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">Automatízalo todo. Pásate el día mirando.</h3>

Mira qué agente te necesita. Cada agente es una orca que sale a la superficie cuando te espera y duerme cuando termina.

**Pod solo mira. No cambia nada.** Lee los nombres y el estado de tu espacio de trabajo y tus agentes, incluidos los títulos de los chats. Nunca lee archivos ni conversaciones, no envía nada al exterior y no inicia ni controla agentes.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/cover.png"><img src="https://raw.githubusercontent.com/dosomethingplace/orkit/main/assets/pod.webp" width="1600" alt="Orkit Pod en Deep y Salt. Una orca espera en la superficie rodeada de ondas naranjas, otras nadan y dos duermen en burbujas."></picture>

[Instalar Pod](https://orca.dev/plugins/dosomethingplace.orkit-pod?catalog=community)

Cada agente del espacio de trabajo actual es una orca. Basta mirar el mar para saber quién está trabajando y quién te espera. Pod muestra todos los agentes de los que informa Orca, incluidos Claude Code, Codex y Gemini.

| En el mar | Qué significa |
| --- | --- |
| Va nadando con el grupo | **En curso**. Las orcas nuevas llegan por la izquierda. |
| **?** en la superficie y ondas naranjas | Te toca a ti: **Esperando respuesta** o **Esperando confirmación**. |
| **!** en la superficie | Orca ha informado de un fallo: **Error**. |
| Se desvanece entre dos ondas verde menta | Acaba de terminar. |
| Duerme en una burbuja | Está en **Terminadas**. Sale nadando cuando se reanuda el trabajo. |

Pod solo detecta los fallos mientras su panel está abierto.

Pasa el cursor sobre una orca para ver su nombre, su personalidad y la tarea actual. Haz clic en ella para encontrar esa tarea en la lista. Un chat sin título aparece con el nombre de su orca. La pausa solo detiene la animación: la lista se sigue actualizando. Si tu sistema reduce el movimiento, Pod se abre en pausa y recuerda lo que elijas.

La misma sesión siempre trae de vuelta a la misma orca, incluso en otra terminal. La lista sigue el tema de Orca y está disponible en los seis idiomas de arriba.

Las aletas junto a su rareza indican lo difícil que es ver a una orca: ninguna si es común, una si es poco común, dos si es rara, tres si es épica y cuatro si es legendaria. Las orcas épicas y legendarias hacen una breve entrada, una sola vez.

El cuaderno de la cabecera abre la **Bitácora**, con 17 tipos de orcas por conocer. Cada uno guarda la primera que conociste. Pod las recuerda solo en este ordenador y, si quitas Pod, se borran.

Abre **Orkit Pod** en la barra lateral derecha. Requiere Orca 1.4.313 o posterior. Pod se ejecuta en un panel aislado, donde Orca bloquea el acceso a la red, y solo tiene permiso para leer el espacio de trabajo y el estado de los agentes. Los títulos de los chats vienen de Orca y pueden contener palabras de tu conversación.

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.es.md) · [Instalación](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [Permisos](orca-plugin.json)
