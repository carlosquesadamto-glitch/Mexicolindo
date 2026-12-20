/**
 * COMANDAS · RESTAURANTE
 * Backend en Google Apps Script. Toda la información se guarda en este Google Sheet.
 *
 * Hojas que se crean automáticamente:
 *   - Menu      → productos (edítela directamente en la hoja)
 *   - Comandas  → todas las comandas y su estado
 *   - Ventas    → un registro por cada pago (para el cierre de caja)
 */

const HOJA_MENU = 'Menu';
const HOJA_COMANDAS = 'Comandas';
const HOJA_VENTAS = 'Ventas';
const HOJA_MENSAJES = 'Mensajes';

const CATEGORIAS = ['Bebidas', 'Entradas', 'Platos fuertes'];
const METODOS_PAGO = ['Tarjeta', 'Efectivo', 'SINPE Móvil', 'Uber Eats', 'Pedidos Ya'];
const ESTADOS_ACTIVOS = ['Pendiente', 'Lista'];
const TIPOS = ['MESA', 'PARA LLEVAR', 'UBER', 'PEDIDOS YA'];
const TIPO_LLEVAR = 'PARA LLEVAR';
// Cargo fijo para llevar (empaque). Se cambia desde la app: Cambios → Cargo para llevar.
const CARGO_LLEVAR_INICIAL = 500;
// Servicio para pedidos en MESA (% sobre los productos). Se cambia en Cambios → Servicio en mesa.
const SERVICIO_PCT_INICIAL = 10;
const ESTADOS_PERMITIDOS = ['Pendiente', 'Lista', 'Anulada'];

const COLS_MENU = ['ID', 'Categoría', 'Nombre', 'Precio', 'Disponible'];
const COLS_COMANDAS = ['ID', 'Creada', 'Mesa', 'Mesero', 'Estado', 'Detalle', 'Total', 'Notas',
  'Método de pago', 'Monto recibido', 'Vuelto', 'Pagada', 'Modificada', 'Nº modificaciones', 'Items (JSON)',
  'Tipo', 'Cargo (llevar / servicio)', 'Pagos (JSON)'];
const COLS_MENSAJES = ['ID', 'Fecha', 'De', 'Mensaje', 'Estado', 'Visto'];
const COLS_VENTAS = ['Fecha', 'Comanda', 'Mesa', 'Mesero', 'Monto pagado', 'Método de pago', 'Monto recibido', 'Vuelto', 'Tipo', 'Cargo (llevar / servicio)', 'Pago', 'Productos pagados'];

// Posición (base 0) de cada columna en la hoja Comandas
const C = { id: 0, creada: 1, mesa: 2, mesero: 3, estado: 4, detalle: 5, total: 6, notas: 7, metodo: 8,
  recibido: 9, vuelto: 10, pagada: 11, modificada: 12, mods: 13, items: 14, tipo: 15, cargo: 16, pagos: 17 };

// PIN de administrador inicial. Cámbielo desde la app: Cambios → Cambiar PIN.
const PIN_INICIAL = '1234';

const FORMATO_COLONES = '"₡"#,##0';
const FORMATO_FECHA = 'dd/MM/yyyy HH:mm';

const MENU_INICIAL = [
  ['B01', 'Bebidas', 'Agua de horchata', 1800, true],
  ['B02', 'Bebidas', 'Agua de jamaica', 1800, true],
  ['B03', 'Bebidas', 'Refresco', 1300, true],
  ['B04', 'Bebidas', 'Cerveza nacional', 2000, true],
  ['B05', 'Bebidas', 'Margarita', 3800, true],
  ['B06', 'Bebidas', 'Michelada', 3200, true],
  ['E01', 'Entradas', 'Nachos con queso', 4200, true],
  ['E02', 'Entradas', 'Guacamole con totopos', 3900, true],
  ['E03', 'Entradas', 'Quesadillas (3)', 4500, true],
  ['E04', 'Entradas', 'Elote preparado', 2800, true],
  ['P01', 'Platos fuertes', 'Tacos al pastor (3)', 5500, true],
  ['P02', 'Platos fuertes', 'Burrito de res', 6200, true],
  ['P03', 'Platos fuertes', 'Enchiladas verdes', 5900, true],
  ['P04', 'Platos fuertes', 'Fajitas de pollo', 7200, true],
  ['P05', 'Platos fuertes', 'Chilaquiles rojos', 5400, true]
];

/* ====================== Web app ====================== */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Comandas · Restaurante')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ====================== API ====================== */
/*
 * Todas las llamadas de la app pasan por aquí:
 *   - desde la app de Google (google.script.run.llamar)
 *   - desde la app publicada en GitHub u otro sitio (doPost, por internet)
 * Las funciones internas terminan en "_" para que no se puedan llamar directamente.
 */
const API = {
  getMenu: getMenu_, getMenuCompleto: getMenuCompleto_, guardarPlatillo: guardarPlatillo_, eliminarPlatillo: eliminarPlatillo_,
  getComandas: getComandas_, guardarComanda: guardarComanda_, cambiarEstado: cambiarEstado_, pagarComanda: pagarComanda_,
  getConfig: getConfig_, setServicioPct: setServicioPct_, setCargoLlevar: setCargoLlevar_,
  verificarPin: verificarPin_, cambiarPin: cambiarPin_, setClaveApp: setClaveApp_,
  enviarMensaje: enviarMensaje_, getMensajes: getMensajes_, marcarMensajeVisto: marcarMensajeVisto_,
  getVentas: getVentas_
};

/** Llamada desde la app de Google (google.script.run). */
function llamar(fn, args, clave) {
  return llamar_(fn, args, clave, false);
}

/** Llamada por internet desde la app publicada en GitHub. Recibe {fn, args, clave} en JSON. */
function doPost(e) {
  let r;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    r = { ok: true, data: llamar_(req.fn, req.args, req.clave, true) };
  } catch (err) {
    r = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function llamar_(fn, args, clave, remoto) {
  if (!Object.prototype.hasOwnProperty.call(API, fn)) throw new Error('Función no permitida: ' + fn);
  const real = PropertiesService.getScriptProperties().getProperty('CLAVE_APP');
  // Por internet siempre se exige la clave; en la app de Google, solo si ya se configuró una.
  if (real || remoto) {
    if (!real) throw new Error('CLAVE: La clave de acceso aún no está configurada. El administrador debe crearla en Cambios → Clave de acceso.');
    exigirClave_(clave, real);
  }
  return API[fn].apply(null, Array.isArray(args) ? args : []);
}

/** Tras 10 intentos fallidos se bloquea 5 minutos. */
function exigirClave_(clave, real) {
  const cache = CacheService.getScriptCache();
  const fallos = Number(cache.get('clave_fallos') || 0);
  if (fallos >= 10) throw new Error('CLAVE: Demasiados intentos con clave incorrecta. Espere 5 minutos.');
  if (clave == null || String(clave) === '') throw new Error('CLAVE: Escriba la clave de acceso del restaurante.'); // no cuenta como intento
  if (String(clave) !== real) {
    cache.put('clave_fallos', String(fallos + 1), 300);
    throw new Error('CLAVE: Clave de acceso incorrecta.');
  }
}

/** Crea o cambia la clave de acceso de los aparatos (requiere el PIN de administrador). */
function setClaveApp_(nueva, pin) {
  exigirPin_(pin);
  nueva = String(nueva || '').trim();
  if (nueva.length < 6) throw new Error('La clave debe tener al menos 6 caracteres.');
  PropertiesService.getScriptProperties().setProperty('CLAVE_APP', nueva);
  return true;
}

/* ====================== Configuración ====================== */

/** Ejecute esta función UNA vez desde el editor (botón ▶ Ejecutar) para crear las hojas. */
function configurar() {
  const ss = libro_();

  const com = hoja_(ss, HOJA_COMANDAS, COLS_COMANDAS);
  com.getRange('C:D').setNumberFormat('@');            // Mesa y Mesero como texto
  com.getRange('H:H').setNumberFormat('@');
  com.getRange('B:B').setNumberFormat(FORMATO_FECHA);
  com.getRange('L:M').setNumberFormat(FORMATO_FECHA);
  com.getRange('G:G').setNumberFormat(FORMATO_COLONES);
  com.getRange('J:K').setNumberFormat(FORMATO_COLONES);
  com.getRange('F:F').setWrap(true);
  com.getRange('Q:Q').setNumberFormat(FORMATO_COLONES);
  restaurarEncabezado_(com, COLS_COMANDAS);

  const ven = hoja_(ss, HOJA_VENTAS, COLS_VENTAS);
  ven.getRange('A:A').setNumberFormat(FORMATO_FECHA);
  ven.getRange('C:D').setNumberFormat('@');
  ven.getRange('E:E').setNumberFormat(FORMATO_COLONES);
  ven.getRange('G:H').setNumberFormat(FORMATO_COLONES);
  ven.getRange('J:J').setNumberFormat(FORMATO_COLONES);
  restaurarEncabezado_(ven, COLS_VENTAS);

  const menu = hoja_(ss, HOJA_MENU, COLS_MENU);
  if (menu.getLastRow() < 2) {
    menu.getRange(2, 1, MENU_INICIAL.length, COLS_MENU.length).setValues(MENU_INICIAL);
  }
  const filas = Math.max(menu.getLastRow() - 1, 1);
  menu.getRange(2, 4, filas + 50, 1).setNumberFormat(FORMATO_COLONES);
  menu.getRange(2, 5, filas + 50, 1).insertCheckboxes();
  menu.getRange(2, 2, filas + 50, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(CATEGORIAS, true).setAllowInvalid(true).build());
  menu.autoResizeColumns(1, COLS_MENU.length);

  SpreadsheetApp.flush();
  return 'Hojas listas';
}

function libro_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SS_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Abra el editor desde el Google Sheet (Extensiones → Apps Script) y ejecute "configurar".');
  props.setProperty('SS_ID', ss.getId());
  return ss;
}

function hoja_(ss, nombre, columnas) {
  let sh = ss.getSheetByName(nombre);
  if (!sh) sh = ss.insertSheet(nombre);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, columnas.length).setValues([columnas]);
    sh.setFrozenRows(1);
  }
  sh.getRange(1, 1, 1, columnas.length).setFontWeight('bold');
  return sh;
}

function restaurarEncabezado_(sh, columnas) {
  sh.getRange(1, 1, 1, columnas.length).setNumberFormat('@').setValues([columnas]);
}

function asegurar_() {
  const ss = libro_();
  if (!ss.getSheetByName(HOJA_MENU) || !ss.getSheetByName(HOJA_COMANDAS) || !ss.getSheetByName(HOJA_VENTAS)) {
    configurar();
  }
  return ss;
}

function hojaComandas_() {
  const sh = asegurar_().getSheetByName(HOJA_COMANDAS);
  if (sh.getLastColumn() < COLS_COMANDAS.length) actualizarEncabezados_();
  return sh;
}

/** Agrega las columnas nuevas (Tipo, Cargo para llevar) si la hoja viene de una versión anterior. */
function actualizarEncabezados_() {
  const ss = libro_();
  restaurarEncabezado_(ss.getSheetByName(HOJA_COMANDAS), COLS_COMANDAS);
  restaurarEncabezado_(ss.getSheetByName(HOJA_VENTAS), COLS_VENTAS);
  ss.getSheetByName(HOJA_COMANDAS).getRange(1, 1, 1, COLS_COMANDAS.length).setFontWeight('bold');
  ss.getSheetByName(HOJA_VENTAS).getRange(1, 1, 1, COLS_VENTAS.length).setFontWeight('bold');
}

/* ====================== Menú ====================== */

/** Productos disponibles para la venta. */
function getMenu_() {
  return leerMenu_().filter(function (m) { return m.disponible; });
}

/** Todos los productos, incluidos los no disponibles (sección Cambios, requiere PIN). */
function getMenuCompleto_(pin) {
  exigirPin_(pin);
  return leerMenu_();
}

function leerMenu_() {
  const sh = asegurar_().getSheetByName(HOJA_MENU);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, COLS_MENU.length).getValues()
    .filter(function (r) { return String(r[2]).trim() !== ''; })
    .map(function (r) {
      return {
        id: idMenu_(r),
        categoria: String(r[1]).trim() || 'Otros',
        nombre: String(r[2]).trim(),
        precio: Number(r[3]) || 0,
        disponible: disponible_(r[4])
      };
    });
}

/* ====================== Cambios al menú ====================== */

/** Crea un platillo nuevo o modifica uno existente (si viene p.id). */
function guardarPlatillo_(p, pin) {
  exigirPin_(pin);
  p = p || {};
  const nombre = txt_(p.nombre);
  if (!nombre) throw new Error('Escriba el nombre del platillo.');
  const categoria = txt_(p.categoria);
  if (!categoria) throw new Error('Elija la categoría.');
  const precio = Number(p.precio);
  if (p.precio === '' || p.precio == null || !(precio >= 0)) throw new Error('Escriba un precio válido.');
  const disponible = p.disponible !== false;
  const idActual = String(p.id || '');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = asegurar_().getSheetByName(HOJA_MENU);
    const n = sh.getLastRow() - 1;
    const vals = n > 0 ? sh.getRange(2, 1, n, COLS_MENU.length).getValues() : [];

    const repetido = vals.some(function (r) {
      return String(r[2]).trim().toLowerCase() === nombre.toLowerCase() &&
        String(r[1]).trim() === categoria && idMenu_(r) !== idActual;
    });
    if (repetido) throw new Error('Ya existe "' + nombre + '" en ' + categoria + '.');

    let fila, id;
    if (idActual) {
      const i = vals.findIndex(function (r) { return idMenu_(r) === idActual; });
      if (i < 0) throw new Error('No se encontró el platillo. Recargue la página.');
      fila = i + 2;
      id = String(vals[i][0]).trim() || nuevoIdMenu_(vals, categoria);
    } else {
      fila = sh.getLastRow() + 1;
      id = nuevoIdMenu_(vals, categoria);
    }
    sh.getRange(fila, 1, 1, COLS_MENU.length).setValues([[id, categoria, nombre, precio, disponible]]);
    sh.getRange(fila, 4).setNumberFormat(FORMATO_COLONES);
    sh.getRange(fila, 5).insertCheckboxes();
    return { id: id, categoria: categoria, nombre: nombre, precio: precio, disponible: disponible };
  } finally {
    lock.releaseLock();
  }
}

/** Borra un platillo del menú. Las comandas y reportes anteriores no se afectan. */
function eliminarPlatillo_(id, pin) {
  exigirPin_(pin);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = asegurar_().getSheetByName(HOJA_MENU);
    const n = sh.getLastRow() - 1;
    const vals = n > 0 ? sh.getRange(2, 1, n, COLS_MENU.length).getValues() : [];
    const i = vals.findIndex(function (r) { return idMenu_(r) === String(id); });
    if (i < 0) throw new Error('No se encontró el platillo. Recargue la página.');
    sh.deleteRow(i + 2);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function idMenu_(r) { return String(r[0] || r[2]).trim(); }

function disponible_(v) {
  const s = String(v).trim().toUpperCase();
  return v !== false && s !== 'FALSE' && s !== 'NO';
}

function nuevoIdMenu_(vals, categoria) {
  const pre = { 'Bebidas': 'B', 'Entradas': 'E', 'Platos fuertes': 'P' }[categoria] || 'X';
  const re = new RegExp('^' + pre + '(\\d+)$');
  let max = 0;
  vals.forEach(function (r) { const m = String(r[0]).trim().match(re); if (m) max = Math.max(max, Number(m[1])); });
  return pre + String(max + 1).padStart(2, '0');
}

/* ====================== Comandas ====================== */

/**
 * filtro: 'activas' (pendientes y listas) o 'pagadasHoy'.
 * Se devuelven ordenadas por hora de ingreso (la más antigua primero).
 */
function getComandas_(filtro, pin) {
  if (filtro === 'pagadasHoy') exigirPin_(pin);
  const sh = hojaComandas_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const hoy = claveDia_(new Date());
  return sh.getRange(2, 1, n, COLS_COMANDAS.length).getValues()
    .map(fila_)
    .filter(function (c) {
      if (!c) return false;
      if (filtro === 'pagadasHoy') return c.estado === 'Pagada' && c.pagada && claveDia_(new Date(c.pagada)) === hoy;
      return ESTADOS_ACTIVOS.indexOf(c.estado) >= 0;
    })
    .sort(function (a, b) { return a.creada - b.creada; });
}

/** Crea una comanda nueva o modifica una existente (si viene d.id). */
function guardarComanda_(d) {
  d = d || {};
  const tipo = TIPOS.indexOf(d.tipo) >= 0 ? d.tipo : 'MESA';
  const mesa = txt_(d.mesa);
  if (tipo === 'MESA' && !mesa) throw new Error('Indique la mesa.');
  const mesero = txt_(d.mesero);
  const notas = txt_(d.notas);

  const precios = {};
  getMenu_().forEach(function (m) { precios[m.id] = m.precio; });

  const items = (d.items || []).map(function (i) {
    const id = String(i.id);
    return {
      id: id,
      nombre: String(i.nombre || ''),
      categoria: String(i.categoria || ''),
      precio: precios.hasOwnProperty(id) ? precios[id] : (Number(i.precio) || 0),
      cantidad: Math.max(0, Math.floor(Number(i.cantidad) || 0)),
      nota: String(i.nota || '').trim()
    };
  }).filter(function (i) { return i.cantidad > 0; });
  if (!items.length) throw new Error('La comanda no tiene productos.');

  const subtotal = items.reduce(function (s, i) { return s + i.precio * i.cantidad; }, 0);
  const detalle = items.map(function (i) {
    return i.cantidad + ' x ' + i.nombre + (i.nota ? ' (' + i.nota + ')' : '');
  }).join('\n');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = hojaComandas_();
    const ahora = new Date();

    if (d.id) {
      const f = buscarFila_(sh, d.id);
      if (!f) throw new Error('No se encontró la comanda #' + d.id + '.');
      const r = sh.getRange(f, 1, 1, COLS_COMANDAS.length).getValues()[0];
      if (ESTADOS_ACTIVOS.indexOf(r[C.estado]) < 0) {
        throw new Error('La comanda #' + d.id + ' ya está ' + String(r[C.estado]).toLowerCase() + ' y no se puede modificar.');
      }
      const cargo = tipo === TIPO_LLEVAR && r[C.tipo] === TIPO_LLEVAR && r[C.cargo] !== ''
        ? Number(r[C.cargo]) || 0
        : cargoPara_(tipo, subtotal);
      r[C.tipo] = tipo;
      r[C.cargo] = cargo;
      r[C.mesa] = mesa;
      r[C.mesero] = mesero;
      r[C.estado] = 'Pendiente'; // vuelve a cocina para que vean el cambio
      r[C.detalle] = detalle;
      const pagado = pagos_(r).reduce(function (s, p) { return s + p.monto; }, 0);
      if (subtotal + cargo < pagado) {
        throw new Error('Esta comanda ya tiene pagos por ₡' + pagado + '. El total no puede quedar por debajo de ese monto.');
      }
      r[C.total] = subtotal + cargo;
      r[C.notas] = notas;
      r[C.modificada] = ahora;
      r[C.mods] = (Number(r[C.mods]) || 0) + 1;
      r[C.items] = JSON.stringify(items);
      sh.getRange(f, 1, 1, COLS_COMANDAS.length).setValues([r]);
      return fila_(r);
    }

    const cargo = cargoPara_(tipo, subtotal);
    const r = [siguienteId_(sh), ahora, mesa, mesero, 'Pendiente', detalle, subtotal + cargo, notas,
      '', '', '', '', '', 0, JSON.stringify(items), tipo, cargo, '[]'];
    sh.appendRow(r);
    return fila_(r);
  } finally {
    lock.releaseLock();
  }
}

/** Cambia el estado: 'Pendiente', 'Lista' (cocina terminó) o 'Anulada'. */
function cambiarEstado_(id, estado) {
  if (ESTADOS_PERMITIDOS.indexOf(estado) < 0) throw new Error('Estado no válido: ' + estado);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = hojaComandas_();
    const f = buscarFila_(sh, id);
    if (!f) throw new Error('No se encontró la comanda #' + id + '.');
    const fila = sh.getRange(f, 1, 1, COLS_COMANDAS.length).getValues()[0];
    const actual = fila[C.estado];
    if (ESTADOS_ACTIVOS.indexOf(actual) < 0) throw new Error('La comanda #' + id + ' ya está ' + String(actual).toLowerCase() + '.');
    if (estado === 'Anulada' && pagos_(fila).length) throw new Error('La comanda #' + id + ' ya tiene pagos parciales y no se puede anular.');
    sh.getRange(f, C.estado + 1).setValue(estado);
    return fila_(sh.getRange(f, 1, 1, COLS_COMANDAS.length).getValues()[0]);
  } finally {
    lock.releaseLock();
  }
}

/** Cierra la comanda y registra el pago. metodo: uno de METODOS_PAGO. */
/**
 * Registra un pago (completo o parcial).
 *   metodo:   'Tarjeta' | 'Efectivo' | 'SINPE Móvil' | 'Uber Eats' | 'Pedidos Ya'
 *   recibido: efectivo entregado por el cliente (para calcular el vuelto)
 *   cargo:    (opcional) cargo para llevar ajustado; solo se puede cambiar antes del primer pago
 *   monto:    (opcional) cuánto se paga ahora; si se omite se paga todo lo pendiente
 *   productos:(opcional) [{key, cantidad}] productos que paga esta persona; el monto se calcula con ellos
 * Cuando la suma de pagos cubre el total, la comanda queda Pagada.
 */
function pagarComanda_(id, metodo, recibido, cargo, monto, productos) {
  if (METODOS_PAGO.indexOf(metodo) < 0) throw new Error('Seleccione el método de pago.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = asegurar_();
    const sh = hojaComandas_();
    const f = buscarFila_(sh, id);
    if (!f) throw new Error('No se encontró la comanda #' + id + '.');
    const r = sh.getRange(f, 1, 1, COLS_COMANDAS.length).getValues()[0];
    if (ESTADOS_ACTIVOS.indexOf(r[C.estado]) < 0) throw new Error('La comanda #' + id + ' ya fue cerrada.');
    const pagos = pagos_(r);

    const tipoR = TIPOS.indexOf(r[C.tipo]) >= 0 ? r[C.tipo] : 'MESA';
    if ((tipoR === TIPO_LLEVAR || tipoR === 'MESA') && !pagos.length && cargo !== null && cargo !== undefined && cargo !== '') {
      const nuevo = Number(cargo);
      if (!(nuevo >= 0)) throw new Error('El cargo o servicio no es válido.');
      const subtotal = (Number(r[C.total]) || 0) - (Number(r[C.cargo]) || 0);
      r[C.cargo] = nuevo;
      r[C.total] = subtotal + nuevo;
    }
    const total = Number(r[C.total]) || 0;
    const pagado = pagos.reduce(function (s, p) { return s + p.monto; }, 0);
    const pendiente = Math.max(0, total - pagado);

    let detalleProd = null;
    if (productos && productos.length) {
      const lineas = lineasItems_(r);
      const pagadas = unidadesPagadas_(pagos);
      let suma = 0;
      detalleProd = [];
      productos.forEach(function (sel) {
        const cant = Math.floor(Number(sel.cantidad) || 0);
        if (cant <= 0) return;
        if (sel.key === '__cargo') {
          if (r[C.tipo] !== TIPO_LLEVAR || pagadas.__cargo) throw new Error('El cargo para llevar ya fue pagado.');
          suma += Number(r[C.cargo]) || 0;
          detalleProd.push({ key: '__cargo', nombre: 'Cargo para llevar', cantidad: 1 });
          return;
        }
        const it = lineas[sel.key];
        if (!it) throw new Error('Un producto seleccionado ya no está en la comanda. Vuelva a abrir el cobro.');
        const libres = it.cantidad - (pagadas[sel.key] || 0);
        if (cant > libres) throw new Error('Solo quedan ' + libres + ' de "' + it.nombre + '" por pagar.');
        suma += it.precio * cant;
        detalleProd.push({ key: sel.key, nombre: it.nombre, cantidad: cant });
      });
      if (!detalleProd.length) throw new Error('Seleccione al menos un producto.');
      const servicio = tipoR === 'MESA' ? Number(r[C.cargo]) || 0 : 0;
      if (servicio > 0) {
        // Cada persona paga el servicio proporcional a sus productos; el último pago ajusta el redondeo.
        const elegidos = {};
        detalleProd.forEach(function (x) { elegidos[x.key] = (elegidos[x.key] || 0) + x.cantidad; });
        const completa = Object.keys(lineas).every(function (k) { return (pagadas[k] || 0) + (elegidos[k] || 0) >= lineas[k].cantidad; });
        const subtotal = total - servicio;
        suma = completa ? pendiente : Math.min(pendiente, suma + Math.round(suma * servicio / (subtotal || 1)));
        detalleProd.push({ key: '__servicio', nombre: 'Servicio', cantidad: 1 });
      }
      monto = suma;
    }

    let m = (monto === null || monto === undefined || monto === '') ? pendiente : Math.round(Number(monto));
    if (!(m > 0)) throw new Error('Escriba el monto a pagar.');
    if (m > pendiente) throw new Error('El monto es mayor que lo pendiente (₡' + pendiente + ').');

    let rec = null, vuelto = null;
    if (metodo === 'Efectivo') {
      rec = Number(recibido) || m;
      if (rec < m) throw new Error('El efectivo recibido es menor que el monto a pagar.');
      vuelto = rec - m;
    }
    const ahora = new Date();
    pagos.push({ monto: m, metodo: metodo, recibido: rec, vuelto: vuelto, fecha: ahora.getTime(), productos: detalleProd });
    r[C.pagos] = JSON.stringify(pagos);

    const final = pagado + m >= total;
    if (final) {
      const metodos = [];
      pagos.forEach(function (p) { if (metodos.indexOf(p.metodo) < 0) metodos.push(p.metodo); });
      const ef = pagos.filter(function (p) { return p.metodo === 'Efectivo'; });
      r[C.estado] = 'Pagada';
      r[C.metodo] = metodos.join(' + ');
      r[C.recibido] = ef.length ? ef.reduce(function (s, p) { return s + p.recibido; }, 0) : '';
      r[C.vuelto] = ef.length ? ef.reduce(function (s, p) { return s + p.vuelto; }, 0) : '';
      r[C.pagada] = ahora;
    }
    sh.getRange(f, 1, 1, COLS_COMANDAS.length).setValues([r]);

    const etiqueta = final ? (pagos.length === 1 ? 'Completo' : 'Final (' + pagos.length + ' pagos)') : 'Parcial ' + pagos.length;
    const ven = ss.getSheetByName(HOJA_VENTAS);
    if (ven.getLastColumn() < COLS_VENTAS.length) restaurarEncabezado_(ven, COLS_VENTAS);
    ven.appendRow([ahora, r[C.id], r[C.mesa], r[C.mesero], m, metodo,
      rec === null ? '' : rec, vuelto === null ? '' : vuelto, r[C.tipo] || 'MESA', final ? Number(r[C.cargo]) || 0 : 0, etiqueta,
      detalleProd ? detalleProd.map(function (x) { return x.cantidad + ' x ' + x.nombre; }).join('; ') : '']);
    return fila_(r);
  } finally {
    lock.releaseLock();
  }
}

/** Productos de la comanda agrupados por clave (id + nota). */
function lineasItems_(r) {
  let items = [];
  try { items = JSON.parse(r[C.items] || '[]'); } catch (e) { items = []; }
  const out = {};
  items.forEach(function (i) {
    const k = String(i.id) + '|' + String(i.nota || '');
    if (!out[k]) out[k] = { nombre: i.nombre, precio: Number(i.precio) || 0, cantidad: 0 };
    out[k].cantidad += Number(i.cantidad) || 0;
  });
  return out;
}

/** Unidades ya pagadas por producto (solo de pagos hechos "por productos"). */
function unidadesPagadas_(pagos) {
  const out = {};
  pagos.forEach(function (p) {
    (p.productos || []).forEach(function (x) { out[x.key] = (out[x.key] || 0) + (Number(x.cantidad) || 0); });
  });
  return out;
}

/** Lista de pagos de una fila. Las comandas pagadas antes de esta versión se leen como un solo pago. */
function pagos_(r) {
  let pagos = [];
  try { pagos = JSON.parse(r[C.pagos] || '[]'); } catch (e) { pagos = []; }
  if (!pagos.length && r[C.estado] === 'Pagada') {
    pagos = [{ monto: Number(r[C.total]) || 0, metodo: String(r[C.metodo] || ''),
      recibido: r[C.recibido] === '' ? null : Number(r[C.recibido]),
      vuelto: r[C.vuelto] === '' ? null : Number(r[C.vuelto]), fecha: ms_(r[C.pagada]) }];
  }
  return pagos;
}

/* ====================== Configuración (cargo para llevar) ====================== */

function getCargoLlevar_() {
  const v = PropertiesService.getScriptProperties().getProperty('CARGO_LLEVAR');
  return v === null ? CARGO_LLEVAR_INICIAL : Number(v) || 0;
}

function getServicioPct_() {
  const v = PropertiesService.getScriptProperties().getProperty('SERVICIO_PCT');
  return v === null ? SERVICIO_PCT_INICIAL : Number(v) || 0;
}

/** Cargo automático según el tipo: empaque para llevar o % de servicio en mesa. */
function cargoPara_(tipo, subtotal) {
  if (tipo === TIPO_LLEVAR) return getCargoLlevar_();
  if (tipo === 'MESA') return Math.round(subtotal * getServicioPct_() / 100);
  return 0;
}

/** Ajustes que necesita la app al abrir (no requiere PIN). */
function getConfig_() {
  return { cargoLlevar: getCargoLlevar_(), servicioPct: getServicioPct_(),
    claveActiva: !!PropertiesService.getScriptProperties().getProperty('CLAVE_APP') };
}

function setServicioPct_(pct, pin) {
  exigirPin_(pin);
  const n = Number(pct);
  if (pct === '' || pct === null || !(n >= 0 && n <= 100)) throw new Error('Escriba un porcentaje entre 0 y 100.');
  PropertiesService.getScriptProperties().setProperty('SERVICIO_PCT', String(n));
  return getConfig_();
}

function setCargoLlevar_(monto, pin) {
  exigirPin_(pin);
  const n = Number(monto);
  if (monto === '' || monto === null || !(n >= 0)) throw new Error('Escriba un monto válido (0 o más).');
  PropertiesService.getScriptProperties().setProperty('CARGO_LLEVAR', String(Math.round(n)));
  return getConfig_();
}

/* ====================== PIN de administrador ====================== */

function pinActual_() {
  return PropertiesService.getScriptProperties().getProperty('ADMIN_PIN') || PIN_INICIAL;
}

/** Lanza un error si el PIN no es correcto. Tras 5 intentos fallidos bloquea 5 minutos. */
function exigirPin_(pin) {
  const cache = CacheService.getScriptCache();
  const fallos = Number(cache.get('pin_fallos') || 0);
  if (fallos >= 5) throw new Error('PIN bloqueado por demasiados intentos. Espere 5 minutos.');
  if (String(pin == null ? '' : pin) !== pinActual_()) {
    cache.put('pin_fallos', String(fallos + 1), 300);
    throw new Error('PIN incorrecto.');
  }
  cache.remove('pin_fallos');
}

function verificarPin_(pin) {
  exigirPin_(pin);
  return { ok: true, esInicial: !PropertiesService.getScriptProperties().getProperty('ADMIN_PIN') };
}

function cambiarPin_(actual, nuevo) {
  exigirPin_(actual);
  nuevo = String(nuevo || '');
  if (!/^\d{4,8}$/.test(nuevo)) throw new Error('El PIN nuevo debe tener de 4 a 8 números.');
  PropertiesService.getScriptProperties().setProperty('ADMIN_PIN', nuevo);
  return true;
}

/* ====================== Mensajes a cocina ====================== */

function hojaMensajes_() {
  const ss = libro_();
  let sh = ss.getSheetByName(HOJA_MENSAJES);
  if (!sh) {
    sh = hoja_(ss, HOJA_MENSAJES, COLS_MENSAJES);
    sh.getRange('B:B').setNumberFormat(FORMATO_FECHA);
    sh.getRange('F:F').setNumberFormat(FORMATO_FECHA);
    sh.getRange('C:D').setNumberFormat('@');
    restaurarEncabezado_(sh, COLS_MENSAJES);
  }
  return sh;
}

/** Envía un mensaje que aparece en la TV de cocina hasta que lo marquen como visto. */
function enviarMensaje_(texto, de) {
  const t = txt_(texto).slice(0, 200);
  if (!t) throw new Error('Escriba el mensaje.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = hojaMensajes_();
    sh.appendRow([siguienteId_(sh), new Date(), txt_(de) || 'Sin nombre', t, 'Nuevo', '']);
  } finally {
    lock.releaseLock();
  }
  return getMensajes_();
}

/** Mensajes de hoy y cualquiera que siga sin ver (más antiguos primero). */
function getMensajes_() {
  const sh = hojaMensajes_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  const desde = Math.max(2, last - 199);
  const hoy = claveDia_(new Date());
  return sh.getRange(desde, 1, last - desde + 1, COLS_MENSAJES.length).getValues()
    .filter(function (r) { return r[0] !== ''; })
    .map(function (r) {
      return { id: Number(r[0]), fecha: ms_(r[1]), de: String(r[2] || '').trim(), texto: String(r[3] || '').trim(),
        visto: r[4] === 'Visto', vistoEn: ms_(r[5]) };
    })
    .filter(function (m) { return !m.visto || (m.fecha && claveDia_(new Date(m.fecha)) === hoy); })
    .sort(function (a, b) { return a.fecha - b.fecha; });
}

function marcarMensajeVisto_(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = hojaMensajes_();
    const f = buscarFila_(sh, id);
    if (!f) throw new Error('No se encontró el mensaje.');
    sh.getRange(f, 5, 1, 2).setValues([['Visto', new Date()]]);
    return true;
  } finally {
    lock.releaseLock();
  }
}

/* ====================== Reportes ====================== */

/**
 * Ventas pagadas entre dos fechas (inclusive), formato 'yyyy-MM-dd'.
 * Devuelve { pagadas: [...comandas], anuladas: número }.
 */
function getVentas_(desde, hasta, pin) {
  exigirPin_(pin);
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(desde) || !re.test(hasta)) throw new Error('Seleccione un rango de fechas válido.');
  if (desde > hasta) { const t = desde; desde = hasta; hasta = t; }
  const res = { pagadas: [], anuladas: 0 };
  const sh = hojaComandas_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return res;
  sh.getRange(2, 1, n, COLS_COMANDAS.length).getValues().forEach(function (r) {
    const c = fila_(r);
    if (!c) return;
    if (c.estado === 'Pagada' && c.pagada) {
      const k = claveDia_(new Date(c.pagada));
      if (k >= desde && k <= hasta) res.pagadas.push(c);
    } else if (c.estado === 'Anulada' && c.creada) {
      const k = claveDia_(new Date(c.creada));
      if (k >= desde && k <= hasta) res.anuladas++;
    }
  });
  res.pagadas.sort(function (a, b) { return a.pagada - b.pagada; });
  return res;
}

/* ====================== Utilidades ====================== */

function fila_(r) {
  if (r[C.id] === '' || r[C.id] == null) return null;
  let items = [];
  try { items = JSON.parse(r[C.items] || '[]'); } catch (e) { items = []; }
  return {
    id: Number(r[C.id]),
    creada: ms_(r[C.creada]),
    mesa: String(r[C.mesa]).trim(),
    mesero: String(r[C.mesero] || '').trim(),
    estado: String(r[C.estado]),
    total: Number(r[C.total]) || 0,
    notas: String(r[C.notas] || '').trim(),
    metodo: String(r[C.metodo] || ''),
    recibido: r[C.recibido] === '' ? null : Number(r[C.recibido]),
    vuelto: r[C.vuelto] === '' ? null : Number(r[C.vuelto]),
    pagada: ms_(r[C.pagada]),
    modificada: ms_(r[C.modificada]),
    mods: Number(r[C.mods]) || 0,
    items: items,
    tipo: TIPOS.indexOf(r[C.tipo]) >= 0 ? r[C.tipo] : 'MESA',
    cargo: Number(r[C.cargo]) || 0,
    pagos: pagos_(r),
    pagado: pagos_(r).reduce(function (s, p) { return s + p.monto; }, 0)
  };
}

function ms_(v) {
  if (v instanceof Date) return v.getTime();
  if (!v) return null;
  const t = new Date(v).getTime();
  return isNaN(t) ? null : t;
}

function buscarFila_(sh, id) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const ids = sh.getRange(2, 1, n, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (Number(ids[i][0]) === Number(id)) return i + 2;
  }
  return 0;
}

function siguienteId_(sh) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return 1;
  const ids = sh.getRange(2, 1, n, 1).getValues();
  let max = 0;
  ids.forEach(function (r) { const v = Number(r[0]) || 0; if (v > max) max = v; });
  return max + 1;
}

function claveDia_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

/** Limpia texto y evita que se interprete como fórmula en la hoja. */
function txt_(v) {
  const s = String(v == null ? '' : v).trim();
  return /^[=+\-@]/.test(s) ? ' ' + s : s;
}
