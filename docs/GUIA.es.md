# vermd — visor local de Markdown

Para instalar `vermd` como comando de tu usuario, ejecutar una vez desde la raíz
de esta carpeta (requiere Node.js y npm para instalar el visor):

```sh
bash scripts/instalar_vermd.sh
export PATH="$HOME/.local/bin:$PATH"
```

El instalador copia el comando a `~/.local/bin/vermd` y su visor y dependencias a
`~/.local/bin/.vermd`. Después se puede usar desde cualquier proyecto, incluso si
se mueve o elimina esta carpeta. Conserva
una copia del anterior si lo reemplaza. Si falta esa ruta en `PATH`, la añade a
`~/.zshrc` o `~/.bashrc`, según tu shell, conservando una copia del archivo
anterior. La línea `export PATH` activa el comando en la terminal actual.
No requiere sudo ni modifica el entorno Python del proyecto.

Después, desde cualquier carpeta con archivos Markdown:

```sh
vermd
```

Busca archivos `.md` y `.markdown` en **la carpeta actual**, y muestra un menú
de terminal. Si `fzf` está instalado permite filtrar escribiendo, elegir con las
flechas y abrir con Enter; Esc cancela. Si no está disponible, muestra opciones
numeradas y una opción Cancelar. Se puede forzar esta lista con `vermd --numeros`.
`vermd --recursivo` incluye las subcarpetas.

Abre **directamente el documento seleccionado** en el navegador predeterminado
y muestra su enlace completo en la terminal, por ejemplo
`http://127.0.0.1:45678/clasificacion.md`. No hay una segunda selección en la web.
Incluso la dirección raíz redirige al documento elegido. El puerto se asigna
automáticamente para evitar conflictos con otros visores.

Las aperturas no ejecutan npm/npx, no descargan paquetes ni buscan
actualizaciones. El visor prepara el HTML antes de abrir el navegador y muestra
el tiempo de preparación en milisegundos. La carga del navegador y la generación
de diagramas son tiempos adicionales. Las tablas y los diagramas Mermaid se
renderizan localmente; la biblioteca de diagramas se carga solo si hace falta.
El visor ofrece temas claro y oscuro, con el tema inicial tomado del sistema y
la elección guardada. En cada diagrama hay lupa, botones de zoom, una barra para
graduar su ancho en píxeles y el porcentaje de aumento. Puedes arrastrarlo para
recorrerlo. También admite teclado:
enfoca el diagrama, usa `+`/`-` para cambiar el zoom, `0` para restablecer y las
flechas para desplazarte.
La vista se actualiza al guardar. Mantener la terminal abierta; `Ctrl+C` lo
detiene. `vermd --sin-abrir` permite obtener el enlace sin abrir el navegador;
`VERMD_PORT=8642 vermd` fija un puerto si se prefiere.

Si ya estaba instalado el visor anterior con Markserv, actualizarlo **una vez**:

```sh
bash ~/Escritorio/vermd/scripts/instalar_vermd.sh
```

No hay que reinstalarlo al cambiar de carpeta o de proyecto. Volver a ejecutar
el instalador conserva las dependencias cuando sus versiones ya coinciden.

Para abrir un archivo directamente se puede omitir `.md`:

```sh
vermd clasificacion
```

Tras instalar las dependencias, también se puede ejecutar `./vermd` desde la
raíz o `../vermd` desde `docs`; ambos buscan en la carpeta donde se ejecutan.

Pruebas del visor: `node tests/vermd.test.cjs` (tras instalarlo). El registro de la última validación está en `validacion/vermd.json`.
