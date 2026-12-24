# Para Claude
Eva decide y crea; tú haces lo manual. Habla en español; los textos de los pines van en inglés, en primera persona y sin sonar a IA.

Al pedir «programa la semana X de <cuenta>, N al día»:
1. Abre `<cuenta>/<año>/<Snn fechas>/`, mira cada imagen y rellena `pines.json`. Relee el archivo antes de escribir y no toques los pines con estado `enviado`.
2. Deja los pines en `revisar`. Solo pasan a `ok` cuando Eva los aprueba, en la app o en el chat.
3. `node cli.mjs repartir <carpeta> <al-día> <primera> <última>` (hora de Madrid: usa TZ=Europe/Madrid).
4. Sube a la rama `imagenes`, en `img/`, solo las imágenes aprobadas; escribe su dirección raw en `url`. El repositorio es público.
5. `node cli.mjs csv <carpeta>`.
6. Marca `enviado` solo cuando conste que el CSV está subido a Pinterest.

`pines.json`: `{version:1, pines:[{archivo,titulo,descripcion,tablero,enlace,claves,estado,fecha,url}]}`. Título ≤100, descripción ≤500, fecha ISO en UTC, tablero idéntico al de Pinterest. La lógica está en `js/core.js`; si la cambias, pasa `npm test`.
