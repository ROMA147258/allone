// Prueba lo que entiende el asistente virtual, sin navegador ni conexión. Ejecutar: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CHAT = fileURLToPath(new URL('../../apps/chatbot/', import.meta.url));
const requerir = createRequire(import.meta.url);
const conocimiento = requerir(`${CHAT}Palabras clave.js`);
const { crear, normalizar } = requerir(`${CHAT}Cerebro.js`);
const pagina = {};
new Function('window', fs.readFileSync(`${CHAT}Muestra opciones.js`, 'utf8'))(pagina);
const fichas = pagina.chatMenus;

const todos = [...conocimiento.tramites, ...conocimiento.areas, ...conocimiento.informacion, ...conocimiento.charla];
const nuevo = (almacen) => crear({ conocimiento, fichas, almacen, azar: () => 0 });
const conversar = (...mensajes) => { const c = nuevo(); return mensajes.map((m) => c.responder(m)).at(-1); };

test('cada trámite apunta a una ficha y a menús que existen', () => {
  for (const t of conocimiento.tramites) for (const id of t.ruta) assert.ok(fichas[id], `${t.id}: falta ${id}`);
  const ids = new Set([...conocimiento.tramites, ...conocimiento.areas].map((t) => t.id));
  for (const i of conocimiento.informacion) for (const s of i.sugerencias || []) assert.ok(ids.has(s), `${i.id}: falta ${s}`);
});

const temaDe = (r) => r && (r.id || r.tema);

test('ninguna frase pertenece a dos temas', () => {
  const dueno = new Map();
  for (const t of todos) for (const frase of t.palabras) {
    const n = normalizar(frase);
    assert.ok(!dueno.has(n) || dueno.get(n) === t.id, `"${frase}" está en ${dueno.get(n)} y en ${t.id}`);
    dueno.set(n, t.id);
  }
});

test('cada frase de la lista responde con su tema y con ningún otro', () => {
  const c = nuevo();
  for (const t of todos) for (const frase of t.palabras) {
    c.reiniciar();
    const r = c.responder(frase);
    assert.equal(temaDe(r), t.id, `"${frase}": ${r && r.texto}`);
  }
});

test('frases dichas de otra manera llegan al área correcta', () => {
  const c = nuevo();
  const casos = {
    rentasEstadoCuenta: ['quiero ver si estoy al dia con mis arbitrios', 'cuanta plata debo de mi predio', 'a cuanto asciende mi deuda predial', 'me llego un aviso de cobranza de arbitrios', 'quiero pagar el impuesto predial'],
    rentasConstanciaNoDeuda: ['necesito un papel que diga que no debo nada', 'para vender mi casa me piden constancia de no adeudo', 'como saco el certificado de que no tengo deudas', 'me piden en el banco una constancia de que no debo arbitrios'],
    rentasBeneficios: ['soy jubilado y quiero que me rebajen el impuesto de mi casa', 'mi abuelita es pensionista hay descuento', 'los adultos mayores pagan menos arbitrios', 'exoneracion para pensionistas'],
    rentasFormatos: ['donde bajo el hr y el pu para llenarlo', 'necesito descargar las hojas del autovaluo'],
    rentasVecinosPuntuales: ['que premio hay por pagar a tiempo', 'yo siempre pago puntual tengo algun beneficio', 'descuento por ser vecino puntual', 'que gano si pago puntual'],
    rentasTransferenciaPagos: ['pague por error en el codigo de otra persona', 'mi pago se fue a otro predio', 'deposite a otro contribuyente por equivocacion'],
    rentasPrescripcion: ['mi deuda de arbitrios es muy antigua se puede borrar', 'quiero que prescriban mis deudas del 2010'],
    rentasInscribirPropiedad: ['acabo de comprar un departamento y quiero ponerlo a mi nombre', 'vendi mi casa y sigue saliendo a mi nombre', 'herede la casa de mi mama y quiero registrarla', 'compre un lote que hago para inscribirme como contribuyente'],
    rentasRectificacionAutovaluo: ['el area de mi terreno esta mal en el autovaluo', 'mi autovaluo tiene un error en los metros'],
    rentasIndependizacion: ['quiero dividir mi casa en dos departamentos', 'separar los pisos de mi casa para mis hijos', 'quiero independizar el segundo piso'],
    rcMatrimonioCivil: ['con mi novia nos queremos casar en agosto', 'que papeles llevo para el matrimonio', 'estoy enamorado y me quiero casar por civil', 'cuales son los requisitos para casarse'],
    rcDivorcioUlterior: ['ya paso el tiempo de la separacion y quiero el divorcio definitivo', 'quiero terminar mi divorcio', 'ya me separe hace dos meses por la municipalidad y falta el divorcio'],
    rcSeparacionConvencional: ['mi esposa y yo nos queremos separar de mutuo acuerdo', 'nos vamos a separar los dos estamos de acuerdo', 'mi esposo y yo ya no queremos seguir juntos', 'como inicio la separacion'],
    rcDispensaEdictos: ['no quiero publicar los edictos en el periodico', 'me puedo casar sin publicar edictos'],
    rcExhibicionEdictos: ['me mandaron un edicto de otra municipalidad para que lo peguen', 'donde exhiben los edictos'],
    rcReprogramacion: ['queremos mover la fecha de nuestra boda', 'se puede postergar el matrimonio', 'no podremos casarnos ese dia como cambio la fecha'],
    limpiezaReciclaReciclables: ['tengo muchas botellas y cartones para que se los lleven', 'que hago con el plastico y vidrio', 'donde dejo papel periodico y latas'],
    limpiezaReciclaOrganicos: ['que hago con las cascaras de fruta', 'quiero entregar restos de comida', 'donde llevo la basura organica de mi cocina'],
    limpiezaEcoparque: ['quiero llevar a mis alumnos al ecoparque', 'a que hora abre el yachay mayu', 'que hay en el ecoparque'],
    limpiezaCorteGrass: ['el pasto del parque esta altisimo', 'pueden cortar la hierba de mi jardin', 'el gras del parque ya necesita que lo corten'],
    limpiezaMantenimientoJardines: ['el jardin de mi cuadra esta descuidado', 'nadie riega las plantas del jardin'],
    limpiezaSiembraEspecies: ['quiero que siembren arbolitos frente a mi casa', 'necesito que planten flores en la berma'],
    limpiezaPodaArboles: ['las ramas de un arbol tapan mi ventana', 'hay un arbol enorme que se puede caer', 'manden a cortar las ramas del arbol de mi calle', 'el arbol levanto la vereda'],
    limpiezaVentaTroncos: ['venden leña', 'quiero comprar troncos'],
    limpiezaBaldeo: ['pueden lavar la vereda con agua a presion', 'la calle huele a orines', 'necesito que desinfecten mi calle'],
    limpiezaTechos: ['tengo muebles viejos en la azotea que quiero botar', 'quiero botar un colchon viejo', 'quiero deshacerme de un sillon y una refrigeradora vieja'],
    limpiezaDesmontes: ['termine una obra y me quedo cascajo y ladrillos', 'alguien boto escombros en la esquina', 'necesito que se lleven unas bolsas de tierra y cemento'],
    limpiezaVivero: ['venden plantitas para mi casa', 'donde compro macetas y plantas'],
    limpiezaCompost: ['quiero comprar abono para mis plantas', 'cuanto vale la bolsa de compost', 'venden abono organico'],
    fiscalizacionA: ['quiero pagar mi multa en cuotas', 'me pusieron una papeleta y quiero cancelarla', 'me multaron en mi tienda como pago'],
    fiscalizacionB: ['mi multa ya tiene muchos años ya vencio', 'quiero que prescriba una multa vieja'],
    fiscalizacionC: ['quiero apelar una multa', 'no estoy de acuerdo con la multa que me pusieron', 'la multa es injusta quiero reclamar'],
    transporteA: ['quiero trabajar con mi mototaxi que permiso saco', 'como formalizo mi moto taxi', 'quiero hacer taxi en el distrito'],
    transporteB: ['se vencio mi permiso de mototaxi', 'tengo que renovar mi permiso de operacion', 'mi permiso de mototaxi ya caduco'],
    transporteC: ['cambie de mototaxi y quiero registrar la nueva', 'quiero agregar otro vehiculo a la empresa'],
    transporteD: ['vendi mi mototaxi y quiero darla de baja', 'quiero retirar un vehiculo de la empresa', 'ya no voy a usar mi mototaxi quiero que la borren'],
    transporteE: ['quiero registrar un chofer nuevo', 'va a manejar otra persona mi mototaxi', 'contrate un conductor nuevo para mi mototaxi'],
    transporteF: ['mi chofer ya no trabaja conmigo quiero sacarlo', 'dar de baja a un conductor'],
    transporteCredencial: ['necesito mi carnet de conductor de mototaxi', 'como saco la credencial'],
    transporteReductores: ['los carros pasan muy rapido queremos un rompemuelle', 'poner un gibas en mi calle', 'pongan un rompe muelle frente al colegio'],
    transporteG: ['queremos poner una reja en nuestra calle', 'quiero poner una tranquera en el pasaje', 'solicito permiso para poner una pluma y caseta de vigilancia'],
    transporteH: ['se me perdio el permiso de operacion', 'necesito un duplicado de mi permiso', 'me robaron los papeles del permiso de mi mototaxi'],
    queHaces: ['hola que estas haciendo', 'oye que haces', 'que estas haciendo amigo', 'y tu que haces'],
    tuDia: ['y como te fue hoy', 'que tal tu dia hoy', 'como estuvo tu dia'],
    aburrido: ['estoy bien aburrido', 'que aburrido estoy hoy'],
    solo: ['me siento muy solo'],
    halago: ['eres muy bueno en esto', 'que inteligente eres'],
    gustos: ['que te gusta hacer'],
    broma: ['cuentame un chiste', 'dime algo gracioso', 'otro chiste', 'hazme reir'],
    identidad: ['quien eres tu', 'eres un robot'],
    quePuedes: ['en que me puedes ayudar', 'que sabes hacer', 'en que me ayudas'],
    hora: ['me dices la hora'],
    teQuiero: ['te quiero mucho'],
    amigos: ['quieres ser mi amigo'],
    duermes: ['a que hora te duermes'],
    serenazgo: ['hay unos sujetos sospechosos en mi cuadra'],
    ruido: ['mi vecino pone musica a todo volumen'],
    partidas: ['necesito la partida de nacimiento de mi hijo'],
    corteDeAgua: ['hay un buzon destapado'],
    cansado: ['estoy muy cansado hoy'],
    contento: ['estoy muy contento hoy'],
    juguemos: ['quiero jugar'],
    tengoHambre: ['tengo mucha hambre'],
    fecha: ['que dia es hoy'],
    conversemos: ['quiero conversar contigo'],
    misDatos: ['que haces con mis datos'],
    tuCumple: ['cuando es tu cumpleaños'],
    cumple: ['hoy es mi cumpleaños'],
    disculpas: ['perdon me equivoque'],
    aprendes: ['tu aprendes de lo que te digo'],
    pareja: ['estas enamorado']
  };
  for (const [id, frases] of Object.entries(casos)) for (const frase of frases) {
    c.reiniciar();
    assert.equal(temaDe(c.responder(frase)), id, frase);
  }
});

test('la charla y los trámites no se cruzan', () => {
  assert.match(conversar('hola como estas').texto, /^¡Hola! .*¿Y tú\?/);
  assert.equal(temaDe(conversar('hola como estas', 'que haces')), 'queHaces');
  assert.match(conversar('como estas', 'bien gracias y tú').texto, /Yo también/);
  for (const [frase, id] of [
    ['que haces con el desmonte', 'limpiezaDesmontes'],
    ['que haces si me multan', 'fiscalizacionA'],
    ['estoy cansado de la basura en mi calle', 'basura'],
    ['no funciona el semaforo', 'semaforo'],
    ['mi pareja no quiere firmar el divorcio', 'rcDivorcioUlterior'],
    ['hola como estas quiero casarme', 'rcMatrimonioCivil']
  ]) assert.equal(temaDe(conversar(frase)), id, frase);
  assert.notEqual(temaDe(conversar('asunto de mi casita')), 'transporteG');
  assert.equal(conversar('multas', 'no puedo pagar mi multa').id, 'fiscalizacionA');
  assert.match(conversar('soy Rosa', 'sabes mi nombre').texto, /Te llamas Rosa/);
});

test('entiende frases completas, jerga y faltas de ortografía', () => {
  for (const [frase, id] of [
    ['hola buenas tardes quisiera saber cuanto debo de mi casa', 'rentasEstadoCuenta'],
    ['kiero pagar mis arvitrios', 'rentasEstadoCuenta'],
    ['ncesito divorsiarme urgente', 'rcDivorcioUlterior'],
    ['permizo para mototacsi', 'transporteA'],
    ['dejaron un monton de ladrillos y tierra en mi cuadra', 'limpiezaDesmontes'],
    ['mi arbol toca los cables de luz', 'limpiezaPodaArboles'],
    ['me pusieron una multa injusta', 'fiscalizacionC'],
    ['se me venció el permiso de la moto', 'transporteB'],
    ['me caso en marzo pero queremos cambiar la fecha', 'rcReprogramacion'],
    ['me robaron el permiso de mi mototaxi', 'transporteH']
  ]) assert.equal(nuevo().responder(frase).id, id, frase);
});

test('recuerda de qué se habla', () => {
  assert.match(conversar('me quiero casar', 'y cuánto cuesta?').texto, /128\.60/);
  assert.match(conversar('me quiero casar', 'y si soy divorciado?').texto, /DIVORCIADOS/);
  assert.equal(conversar('quiero casarme', 'no, quiero divorciarme').id, 'rcDivorcioUlterior');
  assert.equal(conversar('poda y desmonte', 'la segunda').id, 'limpiezaPodaArboles');
  assert.match(conversar('tengo un problema', 'con mi vecino').texto, /convivencia/);
  assert.match(conversar('hola soy Rosa', 'chau').texto, /Rosa/);
});

test('no inventa un costo que no tiene', () => {
  assert.match(conversar('cuanto cuesta la poda').texto, /No tengo el costo/);
});

test('no confunde palabras comunes con insultos ni con otros temas', () => {
  assert.match(conversar('hay basura en mi calle').texto, /registrar estos pedidos/);
  for (const frase of ['compre una computadora', 'soy diputado', 'quien gano el partido']) assert.doesNotMatch(conversar(frase).texto, /respeto|insultos|partidas/, frase);
  assert.match(conversar('hay ratas en mi calle').texto, /desinfección/);
  assert.match(conversar('eres una m*erda').texto, /respeto/);
});

test('las emergencias van primero', () => {
  assert.match(conversar('hay un ladron en el techo de mi casa').texto, /105/);
  assert.match(conversar('hay un incendio en el techo de mi vecino').texto, /116/);
  assert.match(conversar('mi esposo me pega').texto, /Línea 100/);
  assert.match(conversar('me quiero suicidar').texto, /113/);
});

test('reconoce los tickets dentro de una frase', () => {
  assert.deepEqual(conversar('mi ticket es K4X9Z'), { tipo: 'ticket', codigo: 'K4X9Z' });
  assert.deepEqual(conversar('ticket 20'), { tipo: 'ticket', codigo: '20' });
  assert.deepEqual(conversar('como va mi solicitud'), { tipo: 'ticket', codigo: '' });
});

test('aprende una frase cuando el vecino aclara qué quería, y la puede olvidar', () => {
  const datos = new Map();
  const almacen = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v), removeItem: (k) => datos.delete(k) };
  const frase = 'el asunto del zaguan';
  const antes = nuevo(almacen);
  assert.equal(antes.responder(frase).tipo, 'texto');
  antes.elegir('rentasInscribirPropiedad');
  const despues = nuevo(almacen);
  assert.equal(despues.responder(frase).id, 'rentasInscribirPropiedad');
  despues.responder('olvida lo aprendido');
  assert.equal(nuevo(almacen).responder(frase).tipo, 'texto');
  datos.set('goberna_chat_aprendido', '{dañado');
  assert.equal(nuevo(almacen).responder('multas').id, 'fiscalizacionA');
});

test('en los formularios distingue un dato de una consulta', () => {
  const c = nuevo();
  for (const n of ['Rosa Flores', "José D'Angelo Ñahui", 'Leo']) assert.ok(c.pareceNombre(n), n);
  for (const n of ['quiero ver mi deuda', '¿cuánto cuesta?', '12345678']) assert.ok(!c.pareceNombre(n), n);
  assert.ok(c.quiereCancelar('ya no quiero'));
  assert.ok(!c.quiereCancelar('no pasa el camión'));
});

// ---------- Conversación por voz ----------
const voz = requerir(`${CHAT}Voz.js`);

test('la voz lee el texto sin emojis, asteriscos ni enlaces', () => {
  assert.equal(voz.paraLeer('✔ Has elegido 🧹 **Limpieza**.\n\n• Costo: S/ 20.50\n• Ver https://muni.pe/x'),
    'Has elegido Limpieza. Costo: 20.50 soles. Ver el enlace que ves en pantalla.');
  assert.equal(voz.paraLeer('📋 Ticket N° 48'), 'Ticket número 48.');
});

test('la voz corta las respuestas largas y avisa que siguen en pantalla', () => {
  const trozos = voz.enTrozos('Esta es una frase de prueba para leer. '.repeat(40).trim());
  assert.equal(trozos.at(-1), 'El resto lo tienes en pantalla.');
  assert.ok(voz.enTrozos('palabra '.repeat(60).trim()).every((t) => t.length <= 180));
  assert.deepEqual(voz.enTrozos(''), []);
});

test('las opciones se eligen por nombre o por número', () => {
  const nombres = ['🌳 Poda de árboles', '🍂 Venta de Compost', '↩️ Volver'];
  assert.equal(voz.elegirOpcion('poda de arboles', nombres), 0);
  assert.equal(voz.elegirOpcion('la segunda', nombres), 1);
  assert.equal(voz.elegirOpcion('opción dos', nombres), 1);
  assert.equal(voz.elegirOpcion('la última', nombres), 2);
  assert.equal(voz.elegirOpcion('ocho', nombres), -1);
  assert.equal(voz.elegirOpcion('tengo dos perros', nombres), -1);
  assert.equal(voz.numeroDicho('cinco estrellas'), 5);
  assert.equal(voz.numeroDicho('45678912'), null);
});

test('reconoce cuándo terminar o repetir, sin confundirlo con una consulta', () => {
  assert.ok(voz.quiereTerminar('Terminar conversación'));
  assert.ok(!voz.quiereTerminar('terminar mi matrimonio'));
  assert.ok(voz.quiereRepetir('¿Puedes repetir, por favor?'));
  assert.ok(!voz.quiereRepetir('otra vez no recogieron la basura'));
});

// ---------- IA local (sin encender el motor) ----------
const IA = fileURLToPath(new URL('../../ia/', import.meta.url));
const ia = requerir(`${IA}asistente.js`);
const { buscar } = requerir(`${IA}buscador.js`);

test('la IA recibe los textos que tratan de la pregunta', () => {
  const ids = (q) => buscar(q).map((t) => t.id);
  assert.equal(ids('puedo casarme si mi pareja es extranjera')[0], 'rcMatrimonioCivil');
  const dos = ids('mi vecino botó escombros en mi puerta y además debo arbitrios');
  assert.ok(dos.includes('limpiezaDesmontes') && dos.includes('rentasEstadoCuenta'), dos.join());
  assert.deepEqual(buscar('quién es el presidente de Francia'), []);
});

test('se descarta una respuesta de la IA con números o enlaces inventados', () => {
  const fuente = 'Cuesta 20.00 soles. Ver https://muni.pe/a. Central (01) 719-7100';
  assert.equal(ia.revisar('Cuesta 20 soles. Llama al (01) 719-7100.', fuente), 'Cuesta 20 soles. Llama al (01) 719-7100.');
  assert.equal(ia.revisar('Cuesta 50 soles.', fuente), null);
  assert.equal(ia.revisar('Entra a https://otra.pe/a.', fuente), null);
  assert.equal(ia.revisar('No_SE\n\nPero llama a la central.', fuente), null);
  assert.equal(ia.revisar('No se puede hacer por teléfono.', fuente), 'No se puede hacer por teléfono.');
});

test('la IA no recibe DNI, teléfonos ni correos', () => {
  assert.equal(ia.taparDatos('DNI 45678912, cel 987 654 321, a@b.pe, año 2026'), 'DNI [número], cel [número], [correo], año 2026');
});
