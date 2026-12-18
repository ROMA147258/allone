/**
 * CONSTANTES DE CANCHAS Y TARIFAS
 * Sistema de Reserva de Canchas y Lozas Deportivas
 */

const CANCHAS = [
  {
    id: "grass-los-camarones",
    nombre: "Grass Sintético Los Camarones",
    tipo: "grass",
    direccion: "Parque Carlos Ernesto Giusti Acuña, Callao",
    queryMapa: "Parque Carlos Ernesto Giusti Acuña, Callao",
    imagen: "camarones.jpg",
    descripcion: "Cancha de césped sintético ideal para fútbol 7 y entrenamiento."
  },
  {
    id: "grass-los-conquistadores",
    nombre: "Grass Sintético Los Conquistadores",
    tipo: "grass",
    direccion: "668 Auxiliar Av. Elmer Faucett",
    queryMapa: "668 Auxiliar Av. Elmer Faucett",
    imagen: "conquistadores.jpg",
    descripcion: "Cancha sintética de alta resistencia con iluminación nocturna."
  },
  {
    id: "grass-chumpitaz",
    nombre: "Grass Sintético Chumpitaz",
    tipo: "grass",
    direccion: "Av. Morales Duárez 1540, Lima 07006",
    queryMapa: "Av. Morales Duárez 1540, Lima 07006",
    imagen: "chumpitaz-grass.jpg",
    descripcion: "Complejo deportivo con césped sintético reglamentario."
  },
  {
    id: "losa-los-conquistadores",
    nombre: "Losa Deportiva Los Conquistadores",
    tipo: "losa",
    direccion: "Auxiliar Av. Elmer Faucett 602, Carmen de La Legua - Reynoso 07006",
    queryMapa: "Auxiliar Av. Elmer Faucett 602, Carmen de La Legua - Reynoso 07006, Perú",
    imagen: "conquistadores-losa.jpg",
    descripcion: "Losa multideportiva para vóley, básquetbol y futsal."
  },
  {
    id: "losa-chumpitaz",
    nombre: "Losa Deportiva Chumpitaz",
    tipo: "losa",
    direccion: "Av. Morales Duárez 1540, Lima 07006",
    queryMapa: "Av. Morales Duárez 1540, Lima 07006",
    imagen: "chumpitaz-losa.jpg",
    descripcion: "Losa multifuncional pavimentada de alto impacto."
  }
];

const TARIFAS = {
  grass: {
    dia: 40,    // Antes de las 17:00
    noche: 60   // A partir de las 17:00
  },
  losa: {
    dia: 12,    // Antes de las 17:00
    noche: 15   // A partir de las 17:00
  }
};

const ESTADOS_RESERVA = {
  HOLD: "HOLD",
  PAGADO: "PAGADO",
  PENDIENTE: "PENDIENTE",
  CANCELADO: "CANCELADO"
};

const CONFIG_HORARIOS = {
  HORA_INICIO: 8,
  HORA_FIN: 23,
  DURACION_HOLD_MINUTOS: 10,
  HORA_CAMBIO_TARIFA: 17
};

module.exports = {
  CANCHAS,
  TARIFAS,
  ESTADOS_RESERVA,
  CONFIG_HORARIOS
};

