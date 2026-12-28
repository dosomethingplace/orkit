# Orkit Tide

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <strong>Español</strong> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">Tema nuevo. Los mismos bugs.</h3>

![Orca en Deep, con una terminal delante de una luna cobriza y su luz sobre el agua oscura](images/workspace-deep.png)

[Instalar Tide](https://orca.dev/plugins/dosomethingplace.orkit-tide?catalog=community)

Cada minuto pasa una noche detrás de tus terminales y chats. La luna sale del mar, cruza el cielo y vuelve a hundirse, y su luz sobre el agua se inclina tras ella. En Salt es el sol. **Para verla, baja la opacidad del fondo de Orca a 0.3.**

Tu código está en una página junto al agua. En Deep, las palabras clave en coral y las cadenas en verde menta destacan sobre una página casi negra, y las barras laterales, la barra de pestañas y las terminales tienen el color del mar profundo. Salt combina bermellón y verde sobre un papel cálido, rodeado de agua de un menta pálido. Cada elemento de sintaxis conserva su gama de colores al cambiar de tema.

![Una luna en Deep y un sol en Salt sobre el agua, detrás del texto de una terminal](images/cover.png)

| Tema | Aplicación y editor | Terminal | Fondo |
| --- | --- | --- | --- |
| Orkit Tide · Deep | [Deep](themes/dark.json) | [ANSI](terminal/dark.json) | [Imagen](images/deep-water.png) · [Vídeo](images/deep-water.mp4) |
| Orkit Tide · Salt | [Salt](themes/light.json) | [ANSI](terminal/light.json) | [Imagen](images/salt-water.png) · [Vídeo](images/salt-water.mp4) |

## Cómo aplicar Tide

Si instalas Tide desde Orca, los dos temas y sus paletas de terminal se activan al momento. Si lo instalaste desde la línea de comandos o con un agente, actívalos tú.

1. En **Ajustes → Apariencia**, elige **Orkit Tide · Deep** en **Tema oscuro** y **Orkit Tide · Salt** en **Tema claro**.
2. En **Temas de terminal**, elige las paletas del mismo nombre.
3. En los ajustes de la terminal, baja **Opacidad del fondo** de 1 a **0.3**. Con 1, la terminal tapa el agua por completo.

El agua se mueve en Orca 1.4.254 y posteriores mientras su ventana está delante. Las versiones anteriores muestran una imagen fija. En los chats, el agua se ve mucho más tenue que en las terminales.

Para detener solo el movimiento, activa la reducción de movimiento en los ajustes del sistema. Para quitar el agua, vuelve a poner **Opacidad del fondo** en 1. Si activas **Reducir efectos visuales** en Orca o la reducción de transparencia del sistema, también desaparece la imagen.

Tide solo incluye temas, paletas y las imágenes de fondo. Ni siquiera el fondo en movimiento contiene código ni necesita permisos.

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.es.md) · [Instalación](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [Manifiesto](orca-plugin.json)
