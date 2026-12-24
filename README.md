# Pines

App personal para revisar y programar pines de Pinterest en tres cuentas, sin suscripciones. Se abre en Chrome o Edge en el ordenador y trabaja sobre una carpeta tuya. En la web solo está el código; los textos y las imágenes se quedan en tu carpeta, salvo las imágenes aprobadas, que se copian a la rama `imagenes` para que Pinterest pueda recogerlas.

```
RRSS/
  ambition/2027/S03 18ene-24ene/   imágenes + pines.json + CSV
  witch/…
  luxe/…
```

Crear las semanas de un año: `node cli.mjs carpetas <RRSS> 2027`.

1. Mete las imágenes en la carpeta de la semana (lunes a domingo).
2. Claude escribe los textos en `pines.json`, o los pones tú en la app.
3. Aprueba, reparte las horas y genera el archivo.
4. Súbelo a Pinterest: Configuración → Importar contenido.

Pruebas: `npm test`.
