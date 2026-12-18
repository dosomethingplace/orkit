# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <strong>Español</strong> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">Automatízalo todo. Pásate el día mirando.</h3>

![Agentes agrupados por estado](images/cover.png)

Cada agente tiene un compañero de píxeles. Selecciónalo para ver su nombre, personalidad y accesorios. Con el mismo ID de sesión, tu compañero vuelve incluso en otra terminal. Si falta el ID de sesión, Pod usa el de la terminal o, en último caso, la posición en la lista.

Cada delfín representa a un agente. Selecciona un delfín o una tarea para ver los detalles. En la superficie, **?** indica que el agente espera una respuesta y **!** indica un bloqueo o un fallo comunicado por Orca. Al completar una tarea, el delfín salta. Puedes pausar la animación sin detener a los agentes.

Abre **Orkit Pod** en la barra lateral de Orca. El espacio de trabajo activo aparece arriba. Primero verás los agentes en espera o bloqueados, luego los que están trabajando y, por último, los que han terminado. El tiempo indica cuánto lleva cada agente en su estado actual o cuándo terminó. Si no hay título, Pod muestra el proveedor y la posición en la lista.

- En **New agent**, elige Codex, Claude Code o Gemini. Si quieres, escribe una tarea y pulsa **Start** para iniciar el agente en una terminal en segundo plano. Primero debes configurar la CLI correspondiente en Orca.
- **Recent** muestra las sesiones compatibles entre las diez entradas más recientes del espacio de trabajo. Al pulsar **Resume**, Pod vuelve a comprobar el espacio y la sesión antes de abrir una terminal. Las sesiones activas siguen en su terminal original.

Pod requiere Orca 1.4.313 o posterior. El [proceso de Node.js](src/worker.ts) se ejecuta con los permisos de tu cuenta local. Pod solicita acceso al espacio de trabajo, al estado de los agentes y al historial de sesiones, además de permiso para iniciar agentes. El título de una sesión puede incluir el inicio de tu instrucción. Pod solo consulta el historial al usar Recent o Resume y no almacena instrucciones ni datos de sesión.

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.es.md) · [Instalación](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [Permisos](orca-plugin.json)
