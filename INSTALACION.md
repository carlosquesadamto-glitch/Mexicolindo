# México Lindo · Sistema de comandas

Aplicación web para celular, PC y TV. Todo se guarda en un Google Sheet.

## Archivos
- **Code.gs**: el servidor, que lee y escribe en el Google Sheet.
- **Index.html**: la aplicación (ya trae el logo incluido).

## Instalación (unos 10 minutos)

1. Cree un **Google Sheet nuevo** (por ejemplo "México Lindo – Comandas").
2. En el Sheet vaya a **Extensiones → Apps Script**.
3. Borre el contenido de `Código.gs` y pegue todo el contenido de **Code.gs**. Guarde (💾).
4. Haga clic en **＋ → HTML**, llame al archivo exactamente **Index** y pegue todo el contenido de **Index.html**. Guarde.
5. En **⚙ Configuración del proyecto**, ponga la zona horaria **(GMT-06:00) Costa Rica**.
6. Arriba, elija la función **configurar** y presione **▶ Ejecutar**. Autorice los permisos que le pida Google.
   Se crean las hojas **Menu**, **Comandas** y **Ventas**, con un menú de ejemplo.
7. **Implementar → Nueva implementación → ⚙ Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona** (o "Cualquier usuario con cuenta de Google" si todos los meseros usan Gmail).
   - Presione **Implementar** y copie la URL que termina en `/exec`.

## Uso

| Dispositivo | Dirección |
|---|---|
| Celular del mesero | La URL `/exec`. En el navegador elija "Agregar a pantalla de inicio" para usarla como una app. |
| PC de caja | La misma URL. Use la pestaña **Caja** para el cierre del día. |
| TV de cocina | La URL con `?vista=tv` al final, por ejemplo `https://script.google.com/.../exec?vista=tv`. Presione **Pantalla completa** (o F11). |

- **Nueva comanda**: elija la categoría (Bebidas, Entradas, Platos fuertes), toque los productos, escriba la mesa y luego presione **Enviar a cocina**. Cada producto acepta una nota, por ejemplo "sin cebolla".
- **Tipo de pedido**: al crear la comanda elija 🍽️ **Mesa**, 🥡 **Para llevar**, 🚗 **Uber** o 🛵 **Pedidos Ya**. Se ve grande y con color arriba de cada comanda, en la TV y en el cobro.
  - En **Mesa**, el número de mesa es obligatorio.
  - En los otros tipos puede escribir, si quiere, el nombre del cliente o el número de orden.
- **Cargo para llevar**: los pedidos PARA LLEVAR suman solos un cargo fijo. El monto inicial es **₡500**.
  - Para cambiar el monto por defecto: **Cambios → 🥡 Cargo para llevar**.
  - Al **cobrar** aparece el cargo en un campo que se puede ajustar (por ejemplo, ponerlo en 0) solo para ese pedido.
  - Los reportes muestran las ventas por tipo de pedido y el total de cargos cobrados.
- **Servicio en mesa (10%)**: los pedidos en MESA suman solos un servicio del **10%** sobre los productos. Se ve en el pedido, en la comanda y al cobrar.
  - Para cambiar el porcentaje por defecto: **Cambios → 🧾 Servicio en mesa**.
  - **Al cobrar** el servicio aparece **predefinido en 10%**, con el monto calculado al lado (por ejemplo "10 % = ₡1 480"). Puede cambiar el porcentaje y el monto se recalcula solo. El botón **Sin servicio** lo deja en 0%. Solo se puede cambiar antes del primer pago.
  - **Por productos**: cada persona paga el servicio proporcional a lo suyo. El último pago ajusta el redondeo para que cuadre exacto.
  - Si modifica la comanda, el servicio se recalcula con los productos nuevos.
  - Los reportes muestran el total de servicio cobrado en el panel "Por tipo de pedido".
- **Métodos de pago**: 💳 Tarjeta, 💵 Efectivo, 📱 SINPE Móvil, 🚗 **Uber Eats** y 🛵 **Pedidos Ya**. Al cobrar un pedido de tipo UBER se marca solo "Uber Eats", y en uno de PEDIDOS YA se marca "Pedidos Ya". Se puede cambiar si hace falta. Caja y Reportes muestran cada método por separado.
- **Pagos por separado**: al cobrar, en **Monto a pagar ahora** escriba cuánto paga esa persona, o use los botones **÷ 2**, **÷ 3** o **÷ 4 personas** para dividir la cuenta en partes iguales. Elija el método de esa persona (Tarjeta, Efectivo o SINPE Móvil) y presione **Registrar pago parcial**. La ventana queda abierta para el siguiente pago, con la lista de lo ya pagado y lo que falta.
  - **Pagar por productos**: toque **🧾 Por productos** y marque con ＋ lo que consumió esa persona, por ejemplo 1 de los 2 tacos y la margarita. El monto se calcula solo.
    - Lo ya pagado aparece como "1 de 2 ya pagado" o "✓ Pagado", así no se cobra dos veces.
    - El botón **Todo lo que falta** marca de una vez lo que queda.
    - En los pedidos para llevar, el cargo de empaque aparece como una línea más.
    - En la lista de pagos y en la hoja Ventas (columna "Productos pagados") queda qué pagó cada persona.
  - Se pueden mezclar los dos modos. Por ejemplo, una persona paga sus productos y el resto se paga por monto.
  - Cuando se completa el total, la comanda se cierra sola. En "Método de pago" queda la combinación usada, por ejemplo "Tarjeta + Efectivo".
  - Mientras falte dinero, la tarjeta de la comanda muestra "Pagado ₡X · Falta ₡Y" y el botón cambia a **Cobrar resto**.
  - Una comanda con pagos parciales no se puede anular. Se puede modificar, pero el total no puede quedar por debajo de lo ya pagado.
  - El cargo para llevar solo se puede ajustar antes del primer pago.
  - La hoja **Ventas** guarda una fila por cada pago. La columna "Pago" indica Completo, Parcial 1, Parcial 2… o Final. Caja y Reportes suman cada pago en su método.
- **Comandas**: muestra las comandas abiertas. Desde ahí puede **Modificar**, **Marcar lista**, **Anular** o **Cerrar y cobrar**. Al cobrar se pregunta el método de pago (Tarjeta, Efectivo, SINPE Móvil, Uber Eats o Pedidos Ya). En efectivo, la app calcula el vuelto.
- **Monitor TV**: muestra las comandas en orden de llegada y se actualiza cada 10 segundos. Cuando hay muchas, **las tarjetas se achican solas para que todas quepan en la pantalla** sin tener que bajar, y vuelven al tamaño normal cuando quedan pocas. Si hay demasiadas para el tamaño mínimo legible, se puede bajar con el dedo o el mouse. Suena un aviso cuando entra o se modifica una comanda, y las modificadas llevan la etiqueta **MODIFICADA**. El tiempo de espera cambia de color: verde hasta 10 min, amarillo hasta 20 min y rojo después.
  El navegador solo deja sonar el aviso después de un primer toque en la pantalla: presione **🔔 Sonido** una vez.
- **Mensajes a cocina**: en **Comandas** toque **📣 Mensaje a cocina**, o **📣 Avisar** en una comanda, que ya escribe la mesa en el mensaje. Escriba el mensaje o use las frases rápidas ("¿Cuánto le falta?", "Urgente, por favor"…).
  - En la TV aparece en grande arriba de las comandas, con un sonido distinto, y se queda hasta que la cocina toque **✓ Visto**.
  - En la ventana de mensajes se ve si cada mensaje ya fue visto y a qué hora.
  - Todo queda guardado en la hoja **Mensajes**.
- **Caja**: muestra el total del día y el desglose por cada método de pago.
- **Reportes**: elija un rango de fechas (Desde / Hasta) o use los atajos Hoy, Ayer, Últimos 7 días, Este mes y Mes pasado. El reporte incluye:
  - Ventas totales, número de comandas, ticket promedio, comandas anuladas y el mejor día.
  - Un gráfico de ventas por día (por mes si el rango pasa de 2 meses).
  - Ventas por método de pago y por categoría.
  - Productos más vendidos, ventas por mesero y horas pico.
  - Una tabla de detalle por día, con un botón **Copiar tabla** para pegarla en Excel o Google Sheets.
  - La lista de todas las comandas del período.

  Los reportes toman la fecha en que se **pagó** la comanda.

> **Si ya tenía la app instalada:** reemplace Code.gs e Index.html por las versiones nuevas y publique una nueva versión (ver "Actualizar el código después").

## Usar la app desde GitHub (u otro sitio) conectada a su Google Sheet

La app también se puede abrir desde una página publicada en GitHub Pages y trabajar **directo con su Google Sheet**. Se configura una sola vez:

1. **Actualice el código.** Pegue los nuevos **Code.gs** e **Index.html** en Apps Script y guarde.
2. **Cree la clave de acceso.** Publique una nueva versión, abra la app normal de Google y entre a **Cambios** (con el PIN de administrador). En **🔐 Clave de acceso de los aparatos** escriba una clave de al menos 6 caracteres y presione **Guardar**.
   - Desde ese momento, cada celular, PC o TV pide la clave **una sola vez** y la recuerda.
   - Esta clave es distinta del PIN: la usan todos los meseros. El PIN sigue siendo solo para Caja, Reportes y Cambios.
3. **Permita el acceso desde internet.** En Apps Script vaya a **Implementar → Gestionar implementaciones → ✏️**:
   - En **Quién tiene acceso** elija **Cualquier persona**.
   - En **Versión** elija **Nueva versión** y presione **Implementar**. La dirección no cambia.

   Es necesario porque la página de GitHub no puede iniciar sesión con Google. **Hágalo solo después de crear la clave:** con la clave creada, nadie puede ver ni crear comandas sin ella, ni desde GitHub ni desde la dirección de Google.
4. **Conecte cada aparato.** Abra su página de GitHub y toque **🔌 Conectar con mi Google Sheet** (en la franja amarilla de arriba). Pegue la dirección de su app (la que termina en **/exec**) y la clave, y presione **Conectar**. Para la TV, abra la página con `?vista=tv` al final.

**Para desconectar un aparato:** Cambios → **📡 Conexión** → **Desconectar este aparato**.

**Para cambiar la clave:** escriba una nueva en Cambios → Clave de acceso. Todos los aparatos la pedirán de nuevo.

**Protección contra intentos:** si alguien se equivoca de clave 10 veces seguidas, la app se bloquea 5 minutos para todos.

La dirección de su app y la clave **no se guardan en GitHub**. Quedan solo en cada aparato que usted conecte.

## Imprimir tiquetes (papel de 4 cm)
- **Al terminar de cobrar** aparece "✅ Pago completado" con el botón **🖨️ Imprimir tiquete**.
- **Vista previa en PDF:** cada vez que se imprime (tiquete, pre-cuenta o reimpresión) se abre primero la **vista previa del PDF** del tiquete, de 40 mm de ancho. Desde ahí:
  - **🖨️ Imprimir** lo manda a la impresora de tiquetes.
  - **⬇️ Descargar PDF** guarda el archivo, por ejemplo "Tiquete-25.pdf", para enviarlo al cliente por WhatsApp o correo.
  - En el PDF el símbolo de colones aparece como **¢**, porque las fuentes estándar de PDF no traen "₡".
  - La vista previa necesita internet la primera vez que se abre, para cargar el visor. Sin internet se muestra el tiquete normal y se puede imprimir igual.
- **Pre-cuenta:** dentro de la ventana de cobro, el botón **🖨️ Pre-cuenta** imprime la cuenta antes de pagar. Si ya hubo pagos parciales, muestra lo pagado y lo pendiente.
- **Reimprimir:** en Comandas → **Pagadas hoy**, cada comanda tiene **🖨️ Imprimir tiquete**.
- **Contenido:** México Lindo, teléfono (506) 6401-9543, número de tiquete, fecha, mesa o tipo de pedido, mesero, productos con notas, subtotal, servicio o empaque, TOTAL, pagos, recibido y vuelto.
- **Tamaño:** se imprime a **40 mm de ancho** y el largo se ajusta solo al contenido, sin desperdiciar papel.
- **Primera vez en el diálogo de impresión:**
  - Elija la impresora de tiquetes.
  - Márgenes: **Ninguno**.
  - Escala: **100 %**.
  - Desmarque **Encabezados y pies de página**.

  Chrome recuerda estos ajustes.
- **Imprimir sin que aparezca el diálogo (opcional):** en la PC de caja, abra Chrome con un acceso directo que agregue `--kiosk-printing` al final del destino, y deje la impresora de tiquetes como predeterminada.
- **Cambiar el teléfono:** está en Index.html, en la línea `const TELEFONO = '(506) 6401-9543';`.

## PIN de administrador
- **Caja**, **Reportes**, **Cambios** y el filtro **"Pagadas hoy"** piden un PIN. Los meseros pueden tomar pedidos, modificarlos, marcarlos como listos y cobrar sin PIN. El monitor de TV tampoco lo pide.
- **El PIN inicial es `1234`.** Cámbielo apenas instale la app: entre a **Cambios → 🔑 Cambiar PIN** (de 4 a 8 números).
- Una vez ingresado, el PIN queda activo en esa pestaña del navegador hasta que presione **🔒 Bloquear**, cierre la pestaña o pasen 15 minutos sin usar la app.
- Si alguien se equivoca de PIN 5 veces seguidas, la app lo bloquea 5 minutos.
- **Si olvida el PIN:** abra Apps Script → ⚙ Configuración del proyecto → Propiedades del script y borre la propiedad `ADMIN_PIN`. El PIN vuelve a ser `1234`.
- El PIN se revisa en el servidor, así que nadie puede saltárselo desde el navegador.

## Editar el menú: sección **Cambios**
- **＋ Agregar platillo**: escriba el nombre, elija la categoría (Bebidas, Entradas o Platos fuertes), ponga el precio y presione **Guardar**. El código (B07, E05, P06…) se asigna solo.
- **Editar**: cambie el nombre, la categoría, el precio o la disponibilidad.
- **Interruptor verde**: apáguelo para ocultar un platillo agotado sin borrarlo y enciéndalo cuando vuelva a haber.
- **Eliminar**: está dentro de "Editar". Hay que tocarlo dos veces para confirmar.
- Las comandas y los reportes anteriores conservan el nombre y el precio que tenían, aunque después cambie o borre el platillo.
- En el celular o la PC donde se hizo el cambio, el menú se actualiza enseguida. En los otros aparatos se actualiza en el siguiente minuto que abran "Nueva comanda", o al recargar la página.

También puede seguir editando la hoja **Menu** directamente en Google Sheets.

## Actualizar el código después
Si cambia algo en Code.gs o Index.html, vaya a **Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión → Implementar**. La URL no cambia.

## Notas
- Las cuentas Gmail personales muestran arriba un aviso gris de Google ("Esta aplicación fue creada por un usuario de Google Apps Script"). Es normal.
- Cada acción tarda alrededor de 1 segundo en guardarse, porque escribe en Google Sheets.
- Con acceso "Cualquier persona", quien tenga la URL puede usar la app. No la comparta fuera del personal.
