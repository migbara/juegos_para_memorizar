# Juegos para memorizar

Aplicación web para aprender relaciones entre datos. La primera colección contiene 195 Estados miembros u observadores de Naciones Unidas, con nombres comunes en español, capitales, banderas y continentes. La aplicación está preparada para añadir otros conjuntos de datos.

## Requisitos

- Node.js 20 o posterior
- npm

## Arranque local

```bash
npm install
cp .env.example .env
npm run dev
npm run create-admin -- superusuario
```

El comando de creación del superusuario solicita la contraseña sin mostrarla. Después, abre <http://localhost:3000>. El registro de usuarios normales está abierto desde la pantalla de acceso.

En el primer arranque, la aplicación comprueba si existe `data/app.sqlite`:

- Si no existe, crea la base y ejecuta `data/app.sqlite.sql`.
- La plantilla contiene las tablas y los 195 países maestros.
- No contiene usuarios, contraseñas, sesiones, partidas ni progreso.
- El usuario solo debe crear el superusuario después de completar el arranque inicial.

`data/app.sqlite` no se añade al control de versiones: contiene cuentas, sesiones y progreso. Puede eliminarse para recrear una instalación vacía; al arrancar de nuevo, se regenerará desde `data/app.sqlite.sql`.

## Funcionalidades incluidas

- Registro e inicio de sesión con contraseñas hash y sesiones en SQLite.
- Modos «Adivina el país» y «Adivina la capital», con tres opciones aleatorias.
- Partidas de 10, 20 o todas las preguntas; filtro por continente; modo estudio.
- Respuesta incorrecta o tiempo agotado: la pregunta se añade automáticamente al estudio del modo correspondiente.
- Estadísticas por modo, pregunta, evolución temporal e historial.
- Administración de usuarios, historial, desactivación/reactivación y restablecimiento con contraseña temporal.
- Cambio obligatorio de contraseña después de un restablecimiento administrativo.

## Configuración

Copia `.env.example` a `.env` y configura al menos un secreto aleatorio para producción:

```bash
SESSION_SECRET=una-cadena-aleatoria-larga
NODE_ENV=production
PORT=3000
DB_PATH=./data/app.sqlite
```

En producción se sirve la cookie de sesión con la opción `Secure`; por tanto, la aplicación debe estar detrás de HTTPS. Si se ejecuta detrás de un proxy inverso, configura `TRUST_PROXY=true` según el entorno de despliegue.

## Datos y atribución

La selección de países, los nombres comunes y las capitales toman como referencia la primera tabla «Estados miembros y observadores de la Organización de las Naciones Unidas» del [Anexo:Países de Wikipedia en español](https://es.wikipedia.org/wiki/Anexo:Pa%C3%ADses). El contenido reutilizado de Wikipedia está sujeto a [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es); las adaptaciones deben conservar la atribución y compartir bajo una licencia compatible. La lista se guarda como una copia local revisada, no se consulta Wikipedia durante el juego.

Los códigos ISO de país se usan para seleccionar las banderas SVG locales del paquete [`flag-icons`](https://github.com/lipis/flag-icons), distribuido bajo licencia MIT. La lista de códigos y banderas se contrastó también con [`mledoze/countries`](https://github.com/mledoze/countries), bajo la [licencia ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/); esta atribución debe conservarse y los cambios a la base derivada deben compartirse conforme a esa licencia.

Se revisó [`countries.dev/countries`](https://countries.dev/countries) como posible fuente complementaria. No se consulta durante el juego: el conjunto inicial es una copia local revisada y deliberadamente limitada a los 195 registros acordados. La API puede ser útil más adelante para contrastar datos o preparar conjuntos que incluyan territorios dependientes, pero sus valores no sustituyen las decisiones de esta lista.

## Git

El repositorio está inicializado. Antes de registrar el primer hito, revisa los archivos y confirma que `.env`, `node_modules` y `data/app.sqlite` no aparecen en `git status`.
