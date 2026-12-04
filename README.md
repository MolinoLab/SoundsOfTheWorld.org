# Sounds of the World

Mapa sonoro del planeta: un globo en 3D con las grabaciones de campo de [b1tdreamer](https://b1tdreamer.me). Cada punto es un lugar. Al pulsarlo, la cámara se acerca y suena la pieza de SoundCloud. Un botón de play recorre la selección y, al terminar una grabación, salta a otra de la misma categoría.

Hay una versión **light** en [`/light/`](/light/): el mismo archivo y la misma interfaz, sin animaciones (sin giro del logo, sin auto-rotación del globo, sin vuelos de cámara ni anillos).

## Cómo se usa

- **Guide** abre y cierra el menú. `Esc` también lo cierra.
- Cada categoría se enciende o se apaga. Si no queda ninguna encendida, el globo vuelve a mostrar todo el archivo.
- Un clic en un punto acerca el planeta y reproduce ese sonido. La foto es la portada de SoundCloud.
- **Play** empieza el recorrido. Al acabar un tema pasa a otro de la categoría (o de las categorías que estén encendidas). **Pause** detiene el recorrido y el audio.

## Datos

No hay base de datos. El archivo [`public/data/sounds.json`](public/data/sounds.json) sustituye a MariaDB y a los GeoJSON sueltos. Para añadir una grabación, edita ese JSON y, si hace falta, guarda la portada en `public/artwork/`.

Campos: `id`, `slug`, `name`, `description`, `date`, `lat`, `lng`, `category` (`street-music`, `nature`, `soundscapes`, `people-praying`, `poems`), `audioId`, `tags`, `artworkUrl`, `location`. Opcionales: `videoId`, `cardImage`, `permalink`, `approx`, `arTarget`.

## Desarrollo

```bash
npm install
npm run dev
```

El servidor de desarrollo queda en el puerto **4731**.

```bash
npm run build
npm run preview
```

`dist/` es un sitio estático. Nginx puede servirlo con [`nginx.conf.example`](nginx.conf.example).

## Postales AR

`/ar/?id={slug}` abre la postal en el móvil. Un botón grande de reproducción desbloquea el sonido; al enfocar la foto, el vídeo de YouTube arranca solo. El QR impreso debe apuntar a `https://soundsoftheworld.org/ar/?id={slug}` (HTTPS: la cámara no funciona en HTTP).

Hace falta `videoId` y un image target en `public/ar-targets/{nombre}/`. `{nombre}` es el `slug`, o `arTarget` si el fichero no se llama igual. El piloto está en `masai-welcome` y `essaouira`.

Para generar un target (recorte plano por defecto):

```bash
# PowerShell
$env:OVERWRITE_FILES = "true"
npx @8thwall/image-target-cli@latest
```

Respuestas: ruta de la imagen (`public/cards/...`), tipo `1` (flat), crop por defecto `y`, carpeta `public/ar-targets/{nombre}`, nombre `{nombre}`.

El CLI escribe `imagePath` como `image-targets/...`. Cámbialo a la URL pública, por ejemplo `/ar-targets/masai-welcome/masai-welcome_luminance.jpg`. Sin eso el motor no descarga la imagen de referencia.

La experiencia usa el motor de [8th Wall](https://8thwall.org/) (binario libre, con atribución en la página).

## Procedencia

Las coordenadas salen del mapa que estaba publicado en Mapbox y de las tarjetas que vivían en MariaDB (`cards`). Las portadas se descargaron del oEmbed de SoundCloud en el momento de la migración.
