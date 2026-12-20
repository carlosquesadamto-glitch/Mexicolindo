# México Lindo · Sistema de comandas

<img src="assets/logo.png" alt="México Lindo" width="140" align="right">

Aplicación web para tomar pedidos y controlar las comandas del restaurante **México Lindo**. Funciona en celular, PC y TV de cocina, y guarda toda la información en **Google Sheets** mediante **Google Apps Script**. No necesita servidor propio.

Se puede usar de dos formas, y las dos trabajan con el mismo Google Sheet:
- **Desde Google**, con la dirección de la app web de Apps Script.
- **Desde GitHub Pages** (carpeta `docs/`), conectada a esa misma app por internet con una clave de acceso.

## Funciones

- **Toma de pedidos** con el menú separado en Bebidas, Entradas y Platos fuertes, buscador y notas por platillo.
- **Tipos de pedido:** Mesa, Para llevar, Uber y Pedidos Ya, con colores distintos.
- **Cargos automáticos:** servicio del 10 % en mesa y cargo de empaque para llevar. Los dos se pueden editar al cobrar.
- **Monitor de cocina para TV:** comandas en orden de llegada, tiempo de espera, aviso sonoro, ajuste automático al tamaño de la pantalla y mensajes desde el salón.
- **Cobro** con Tarjeta, Efectivo (con cálculo de vuelto), SINPE Móvil, Uber Eats y Pedidos Ya.
- **Pagos parciales:** por monto, dividiendo la cuenta entre 2, 3 o 4, o por productos.
- **Tiquete de 40 mm** con vista previa en PDF, impresión y descarga.
- **Caja del día** y **reportes de ventas** por rango de fechas: método de pago, tipo de pedido, productos, meseros y horas pico.
- **Sección Cambios** para editar el menú, el servicio y el cargo para llevar.
- **PIN de administrador** para Caja, Reportes y Cambios, y **clave de acceso** para los aparatos del personal.

## Estructura del repositorio

```
apps-script/
  Code.gs           Servidor (Apps Script): lee y escribe en el Google Sheet; incluye la API (doPost)
  Index.html        La aplicación completa (ya trae el logo incluido)
  appsscript.json   Manifiesto del proyecto (zona horaria, ajustes de la app web)
docs/
  index.html        La app para GitHub Pages: demostración o conectada a su Google Sheet
src/
  Index.src.html    Código fuente de la interfaz (el logo va como marcador __LOGO__)
  build.py          Genera apps-script/Index.html y docs/index.html
assets/
  logo.png          Logo con fondo transparente
tests/
  gas-sim.js        Simulador de Apps Script en Node para probar Code.gs sin Google
INSTALACION.md      Guía completa de instalación y uso
```

## Instalación en Google Sheets

En resumen (los detalles están en [INSTALACION.md](INSTALACION.md)):

1. Cree un Google Sheet y abra **Extensiones → Apps Script**.
2. Copie `apps-script/Code.gs` en `Código.gs`.
3. Cree un archivo HTML llamado **Index** y copie ahí `apps-script/Index.html`.
4. En **Configuración del proyecto**, ponga la zona horaria **(GMT-06:00) Costa Rica**.
5. Ejecute la función `configurar` una vez y autorice los permisos.
6. Vaya a **Implementar → Nueva implementación → Aplicación web** y use **Ejecutar como: Yo**.
7. Para usarla desde GitHub: cree la **clave de acceso** en Cambios y después cambie el acceso de la implementación a **Cualquier persona**. Los pasos están en [INSTALACION.md](INSTALACION.md#usar-la-app-desde-github-u-otro-sitio-conectada-a-su-google-sheet).

Para abrir el monitor de cocina, agregue `?vista=tv` al final de la dirección de la app.

### Con clasp (opcional)

Si usa [clasp](https://github.com/google/clasp), puede subir la carpeta `apps-script/` directamente:

```bash
cd apps-script
clasp clone <ID-del-script> --rootDir .   # o: clasp create --type sheets
clasp push
```

El archivo `.clasp.json` queda fuera del repositorio (ver `.gitignore`).

## La app en GitHub Pages

La carpeta `docs/` tiene la app para publicar en GitHub Pages. Al abrirla:
- **Sin conectar**, funciona como demostración: guarda los datos solo en el navegador de quien la abre.
- **Conectada**, trabaja con su Google Sheet. Se conecta con el botón **🔌 Conectar con mi Google Sheet**, pegando la dirección `/exec` de su app y la clave de acceso. Esos datos se guardan solo en cada aparato, no en el repositorio.

Para publicarla:

1. En el repositorio, vaya a **Settings → Pages**.
2. En **Source** elija **Deploy from a branch**.
3. Elija la rama **main** y la carpeta **/docs**, y guarde.

En la demostración, el PIN de administrador es `1234`. El botón **Cargar ventas de ejemplo** de la sección Reportes llena dos meses de datos ficticios.

## Modificar la interfaz

Edite `src/Index.src.html` y luego ejecute:

```bash
python3 src/build.py
```

El script regenera `apps-script/Index.html` y `docs/index.html` con el logo incrustado. Después copie el nuevo `Index.html` en Apps Script y publique una nueva versión en **Implementar → Gestionar implementaciones → ✏️ → Nueva versión**.

## API

`Code.gs` recibe por `POST` (con `Content-Type: text/plain`) un JSON `{ fn, args, clave }` y responde `{ ok, data }` o `{ ok: false, error }`. Solo se pueden llamar las funciones de la lista `API`; las internas terminan en `_`. La app de Google usa el mismo camino con `google.script.run.llamar(fn, args, clave)`.

## Pruebas

`tests/gas-sim.js` ejecuta `Code.gs` en Node, simulando Google Sheets y los demás servicios de Apps Script:

```bash
node tests/gas-sim.js apps-script/Code.gs apps-script/Index.html docs/index.html 8765
```

Sirve la app de Google en `http://localhost:8765/gas` y la API en `http://localhost:8765/exec`.

## Seguridad

- **Cree la clave de acceso antes de permitir el acceso a "Cualquier persona".** Con la clave creada, nadie puede usar la app ni la API sin ella.
- Aun así, **no publique la dirección de su app** (`/exec`) ni la clave en el repositorio. La app no las necesita ahí: cada aparato las guarda al conectarse.
- El PIN de `Code.gs` (`PIN_INICIAL = '1234'`) es solo el valor inicial. El PIN real se cambia desde la app y se guarda en las propiedades del script, no en el código.
- Los datos del restaurante (ventas, comandas) viven en su Google Sheet, no en este repositorio.

## Bibliotecas externas

La vista previa en PDF carga, desde jsDelivr y solo cuando se usa, [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 (licencia MIT) y [PDF.js](https://github.com/mozilla/pdf.js) 6.2.108 (licencia Apache 2.0).
