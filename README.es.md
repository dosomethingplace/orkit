![Orkit — Herramientas para Orca](assets/brand/horizon.svg)

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <strong>Español</strong> · <a href="README.pt-BR.md">Português</a>
</p>

Orkit es un [catálogo de plugins](orca-catalog.json) para Orca. Con Tide puedes usar la misma paleta de colores en el editor y la terminal. Con Marks puedes distinguir archivos y carpetas por sus iconos. Puedes instalar cada plugin por separado o usar los dos juntos.

| [Orkit Tide](plugins/tide/) | [Orkit Marks](plugins/marks/) |
| --- | --- |
| ![Resaltado de sintaxis y paletas de la terminal en Deep y Salt](plugins/tide/images/cover.png) | ![Iconos de archivos y carpetas sobre fondos claros y oscuros](plugins/marks/images/cover.png) |
| Deep para el modo oscuro y Salt para el modo claro, cada uno con su propio resaltado de sintaxis y una paleta a juego para la terminal. | 41 iconos SVG para archivos y carpetas. |

Abre el archivo [preview.html](preview.html) de tu copia local del repositorio en el navegador para comparar los colores del código, la vista de diferencias, la terminal y los iconos. La vista previa funciona sin conexión y no modifica la configuración de Orca.

## Instalar desde el catálogo

Si tienes Orca 1.4.246 o una versión posterior, añade el catálogo de Orkit desde la línea de comandos.

```sh
orca plugin catalog add qpwoei0123/orkit --ref main
```

La primera vez, Orca devuelve `approval_required`. Comprueba que las instalaciones y las actualizaciones automáticas usen la rama `main` de `https://github.com/qpwoei0123/orkit.git`. Luego ejecuta el comando con `--approve` que muestra Orca.

Ejecuta el comando correspondiente a cada plugin que quieras instalar.

```sh
orca plugin install qpwoei0123.orkit-tide
orca plugin install qpwoei0123.orkit-marks
```

## Elegir un tema

- En **Settings → Appearance**, selecciona **Orkit Tide · Deep** para el modo oscuro u **Orkit Tide · Salt** para el modo claro. En **Terminal themes**, elige la paleta del mismo nombre. [Guía de Tide en coreano](plugins/tide/README.md)
- En **Settings → Appearance → Icon theme**, selecciona **Orkit Marks**. [Guía de Marks en coreano](plugins/marks/README.md)

## Desarrollo local

Clona el repositorio y carga solo las carpetas de los plugins que quieras modificar.

```sh
git clone https://github.com/qpwoei0123/orkit.git
cd orkit
orca plugin dev load ./plugins/tide --json
orca plugin dev load ./plugins/marks --json
```

Orca vuelve a cargar el plugin cuando cambian los archivos de su carpeta. Para dejar de supervisar una carpeta, ejecuta `orca plugin dev unload ./plugins/tide --json` u `orca plugin dev unload ./plugins/marks --json`.

## Mantenimiento del catálogo

1. Para añadir un plugin, crea `plugins/<nombre>/orca-plugin.json`. Añade al [catálogo](orca-catalog.json) una entrada con `id`, `source`, `categories` y una lista vacía en `releases`. Indica la ruta de la carpeta del plugin en `source.path`. Si modificas los archivos de un plugin existente, incrementa su número de versión.
2. Si cambias los colores de Tide o los iconos de Marks, ejecuta `node scripts/preview.mjs` para actualizar los datos de la vista previa y revisa las imágenes de portada.
3. Ejecuta las pruebas y las comprobaciones de los plugins que aparecen a continuación. Haz primero un commit con los archivos de los plugins.
4. Ejecuta `node scripts/catalog.mjs --write` para actualizar el [catálogo](orca-catalog.json). El [script](scripts/catalog.mjs) usa `release-entry` de Orca para registrar el commit y el hash del contenido de la nueva versión. También añade muestras de los colores de los temas. Conserva los commits y hashes de versiones anteriores y deja la portada y el icono solo en la versión más reciente. Verifica el catálogo y guarda los cambios en un commit aparte.

```sh
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
node scripts/preview.mjs --check
node scripts/catalog.mjs --check
```

Ambos plugins contienen únicamente datos y no solicitan permisos de ejecución. Las [pruebas](tests/) comprueban el contraste de los colores y la asignación de iconos.

[Identidad visual y logotipos](assets/brand/) · [Pruebas de colores e iconos](tests/appearance.test.mjs)
