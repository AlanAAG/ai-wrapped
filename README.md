# AI Wrapped

Tu año con ChatGPT, Codex y Claude Code, contado en tarjetas. Descubre a qué hora apareces más, cuál fue tu tema más usual, cuántos pitches hiciste y qué pregunta se salió del guion. Las métricas salen de tus registros locales y los chistes vienen incluidos.

Abre [`docs/index.html`](docs/index.html) en tu navegador para probar la demo con datos ficticios.

## Haz el tuyo

Necesitas Python 3.9 o posterior. Desde una copia del repo, ejecuta:

```bash
python3 skills/ai-wrapped/scripts/wrapped.py --lang es
```

Abre en tu navegador el archivo HTML que indica la terminal. Por defecto usa el año actual, la hora local y los dos agentes disponibles. Funciona sin API key ni dependencias de Python. En macOS, puedes generar y abrir el visor en un solo paso:

```bash
open "$(python3 skills/ai-wrapped/scripts/wrapped.py --lang es)"
```

También lo puedes instalar como skill en macOS o Linux:

```bash
bash install.sh both
```

Abre una sesión nueva del agente y ejecuta `$ai-wrapped` en Codex o `/ai-wrapped` en Claude Code. Puedes instalar solo uno con `bash install.sh codex` o `bash install.sh claude`.

| Opción | Qué cambia |
| --- | --- |
| `--year 2025` | Elige un año calendario. |
| `--agent codex` o `--agent claude` | Usa solo los registros de ese agente. |
| `--timezone Asia/Shanghai` | Cambia cómo se agrupan los mensajes por hora, día y año. |
| `--lang en` | Genera las tarjetas en inglés. |
| `--demo` | Usa datos ficticios y omite la lectura de registros. |
| `--codex-dir RUTA` o `--claude-dir RUTA` | Usa otra carpeta de sesiones. |

## Usar mi cuenta de ChatGPT

1. En ChatGPT, abre **Configuración → Controles de datos → Exportar datos** y confirma. El enlace te llega cuando esté listo. [Ayuda de ChatGPT](https://help.openai.com/es-419/articles/7260999-exporting-your-chatgpt-history-and-data)
2. Descarga el ZIP. En Finder, abre **ChatGPT Wrapped.command** dentro de este proyecto y elige el ZIP. El lanzador abre tu recap en el navegador.
3. Si prefieres la terminal, ejecuta esto desde el proyecto:

```bash
open "$(python3 skills/ai-wrapped/scripts/wrapped.py --lang es --chatgpt-export "$HOME/Downloads/mi-export.zip")"
```

Puedes elegir el ZIP original, una carpeta extraída o un archivo JSON de conversaciones. El lector procesa mensajes de usuario de la rama activa de cada conversación cuando el export la identifica. El ZIP se lee localmente y no requiere iniciar sesión en AI Wrapped. Por defecto genera el año actual solo para ChatGPT. Añade `--agent all` si lo quieres combinar con Codex y Claude Code.

## Qué incluye tu Wrapped

- **Tus números.** Mensajes de texto, sesiones, día más intenso y reparto entre agentes.
- **Tu horario.** Hora pico, mensajes de madrugada, mes más activo, días de uso y mejor racha.
- **Tu tema en repeat.** Los tres temas más frecuentes entre depuración, diseño, investigación, publicación, construcción, negocios, automatización y escritura. Es una aproximación a tu «favorito» según lo que hablaste.
- **La sala de pitches.** Mensajes con señales como «tengo una idea» o «idea de negocio» y sesiones donde aparecieron. Una idea retomada puede generar varios mensajes.
- **La pregunta más random.** Elige una pregunta con señales de hipótesis, humor o un tema inesperado. En las tarjetas solo aparece el tipo de pregunta.
- **En bucle y alter ego.** Tu coletilla más repetida entre las detectadas y un personaje basado en tu tema principal.

Las tarjetas que necesitan señales específicas aparecen cuando el historial ofrece datos suficientes. Si quieres ver la pregunta exacta en privado, genera tu recap con esta opción:

```bash
private_dir=$(mktemp -d)
python3 skills/ai-wrapped/scripts/wrapped.py --lang es --private-moments "$private_dir/pregunta-privada.txt"
```

El comando indica la ruta del archivo cuando encuentra una candidata. Ese texto puede ser sensible y se guarda aparte del visor y de todas las descargas.

## Comparte lo que tú elijas

- **Instagram Stories.** Abre la tarjeta y toca **Compartir Story**. El menú del sistema muestra los destinos que el dispositivo admite, por ejemplo AirDrop en Mac cuando está disponible. Si aparece **Descargar Story**, guarda el PNG en la galería y abrir Instagram → **+** → **Historia** → **Galería**. Si lo generaste en Mac, pásalo al iPhone por AirDrop. Para pasar varias de una vez, usa **Stories seleccionadas ZIP** y descomprime el archivo. El PNG de Stories es de 1080 × 1920. Usa **Feed PNG** para un post 1080 × 1350.
- **LinkedIn.** Usa **PDF de LinkedIn** para descargar las tarjetas seleccionadas en un solo documento. En LinkedIn, crea un post y adjunta el PDF como documento. **Ver texto para el post** prepara un borrador a partir de tu selección. [Ayuda de LinkedIn](https://www.linkedin.com/help/linkedin/answer/a523060/)
- **Link público.** Revisa las tarjetas que quieras compartir y descarga **Página web HTML**. Sube ese `index.html` a tu propio sitio o a una carpeta `docs/` en tu repo, y selecciona esa rama y carpeta como origen de GitHub Pages. El export guarda solo las tarjetas seleccionadas. [Configurar GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Privacidad y cobertura

El generador lee logs JSONL locales de Codex (`sessions` y `archived_sessions`) y Claude Code (`projects`). Procesa el texto en memoria y escribe únicamente datos agregados y etiquetas predefinidas. El visor y sus exportaciones no incluyen citas de prompts, respuestas, nombres de proyectos, rutas de los logs, identificadores ni fechas exactas de actividad. El visor y sus descargas funcionan sin servidor, telemetría, llamadas a modelos ni recursos externos. El HTML local conserva los agregados para generar las tarjetas. Para compartir, usa el HTML exportado desde el visor y revisa su contenido antes de publicarlo.

Los recuentos se limitan a mensajes de texto reconocidos en los logs o el export de ChatGPT. La cobertura depende del dispositivo, la retención y el formato. Cowork, Cursor y otros agentes quedan fuera de esta versión. Los mensajes solo con imágenes no se cuentan. Las categorías y frases se detectan por palabras clave en español e inglés, así que sirven como pistas. El alter ego es un chiste.

## English quick start

Run `python3 skills/ai-wrapped/scripts/wrapped.py` and open the HTML path it prints. Or run `bash install.sh both` and start a new Codex or Claude Code session to use the AI Wrapped skill. Add `--demo` for a switch-off-your-Wi-Fi example with synthetic data. The viewer exports Instagram PNGs, a LinkedIn document, a caption draft and an offline web page.

## Desarrollo

```bash
python3 -m unittest discover -s tests
node --check skills/ai-wrapped/assets/viewer.js
```

La demo de `docs/` se genera con la misma plantilla del visor y `--demo --lang es --year 2026`. Si cambias la plantilla, genera la demo en una ruta nueva con `--output` y reemplaza `docs/index.html` con ese resultado.
