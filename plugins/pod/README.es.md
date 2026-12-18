# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <strong>Español</strong> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">Automatízalo todo. Pásate el día mirando.</h3>

![Orcas nadando, ondas de espera y burbujas de descanso en Deep y Salt](images/cover.png)

Cada agente tiene una orca cuyo color, manchas y estilo de natación se eligen al azar en cada sesión. Selecciónalo para ver su nombre, personalidad y accesorios. Con el mismo ID de sesión, tu compañero vuelve incluso en otra terminal. Si falta el ID de sesión, Pod usa el de la terminal o, en último caso, la posición en la lista.

Los nuevos compañeros llegan por la izquierda y nadan hacia la derecha con el grupo. Si esperan una respuesta, muestran **?** cerca de la superficie. Si hay un bloqueo o Orca informa de un fallo, se quedan un poco atrás con un **!**. Mientras esperan una respuesta, emiten ondas naranjas a intervalos regulares. Al terminar, emiten dos ondas de color verde menta y se desvanecen sin moverse de su sitio. La tarea queda en la lista. Selecciona un compañero o una tarea para ver los detalles. La pausa solo detiene la animación.

Al terminar, los compañeros descansan en burbujas a la izquierda mientras sigan en la lista de Orca. Pasa el cursor sobre una cara para despertar al compañero y ver su última tarea. Cuando se reanuda el trabajo, la burbuja emite ondas y el compañero sale nadando.

Abre **Orkit Pod** en la barra lateral de Orca. El espacio de trabajo activo aparece arriba. Primero verás los agentes en espera o bloqueados, luego los que están trabajando y, por último, los que han terminado. El tiempo indica cuánto lleva cada agente en su estado actual o cuándo terminó. Si no hay título, Pod muestra el proveedor y la posición en la lista.

Pod requiere Orca 1.4.313 o posterior. Funciona en un panel aislado con acceso de solo lectura al espacio de trabajo y al estado de los agentes. No consulta el historial, inicia agentes ni reanuda sesiones.

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.es.md) · [Instalación](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [Permisos](orca-plugin.json)
