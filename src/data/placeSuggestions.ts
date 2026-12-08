import type {DayEntry} from '../types/calendar';

export const POPULAR_PLACES: string[] = [
  'Madrid',
  'Barcelona',
  'Valencia',
  'Sevilla',
  'Málaga',
  'Bilbao',
  'Ibiza',
  'Palma de Mallorca',
  'Menorca',
  'Formentera',
  'Granada',
  'Córdoba',
  'San Sebastián',
  'Santiago de Compostela',
  'Alicante',
  'Tenerife',
  'Gran Canaria',
  'Lanzarote',
  'Fuerteventura',
  'Zaragoza',
  'Toledo',
  'Salamanca',
  'Marbella',
  'Lisboa',
  'Oporto',
  'Faro',
  'Algarve',
  'París',
  'Niza',
  'Marsella',
  'Lyon',
  'Burdeos',
  'Londres',
  'Edimburgo',
  'Mánchester',
  'Dublín',
  'Roma',
  'Milán',
  'Venecia',
  'Florencia',
  'Nápoles',
  'Bolonia',
  'Sicilia',
  'Cerdeña',
  'Ámsterdam',
  'Róterdam',
  'Bruselas',
  'Brujas',
  'Gante',
  'Berlín',
  'Múnich',
  'Fráncfort',
  'Hamburgo',
  'Viena',
  'Salzburgo',
  'Zúrich',
  'Ginebra',
  'Praga',
  'Budapest',
  'Cracovia',
  'Varsovia',
  'Atenas',
  'Santorini',
  'Mikonos',
  'Creta',
  'Estambul',
  'Copenhague',
  'Estocolmo',
  'Oslo',
  'Reikiavik',
  'Marrakech',
  'Tánger',
  'Casablanca',
  'El Cairo',
  'Nueva York',
  'Miami',
  'Los Ángeles',
  'San Francisco',
  'Chicago',
  'Orlando',
  'Cancún',
  'Ciudad de México',
  'Bogotá',
  'Medellín',
  'Lima',
  'Buenos Aires',
  'Santiago de Chile',
  'São Paulo',
  'Río de Janeiro',
  'Brotas',
  'Tokio',
  'Kioto',
  'Osaka',
  'Seúl',
  'Bangkok',
  'Bali',
  'Singapur',
  'Dubái',
];

export const CATEGORY_PRESETS: Record<
  | 'flightDesc'
  | 'carDesc'
  | 'publicTransportDesc'
  | 'transportDesc'
  | 'hotelDesc'
  | 'foodDesc'
  | 'activitiesDesc'
  | 'excursionsDesc'
  | 'otherDesc',
  string[]
> = {
  flightDesc: [
    'Vuelo de ida',
    'Vuelo de vuelta',
    'Iberia',
    'Vueling',
    'Ryanair',
    'Air Europa',
    'EasyJet',
    'Equipaje facturado',
    'Selección de asiento',
  ],
  carDesc: [
    'Alquiler de coche',
    'Gasolina / repostaje',
    'Peajes autopista',
    'Parking',
    'Seguro de coche',
  ],
  publicTransportDesc: [
    'Billete de metro',
    'Autobús aeropuerto',
    'Tren / AVE',
    'Tranvía',
    'Abono transporte diario',
    'Ferry / barco',
  ],
  transportDesc: [
    'Uber aeropuerto',
    'Taxi aeropuerto',
    'Taxi centro',
    'Cabify',
    'Bolt',
    'Traslado privado',
  ],
  hotelDesc: [
    'Hotel · 1 noche',
    'Apartamento turístico',
    'Hostal / pensión',
    'Tasa turística',
    'Desayuno en hotel',
    'Check-in / depósito',
  ],
  foodDesc: [
    'Desayuno',
    'Comida / menú del día',
    'Cena',
    'Cafés y agua',
    'Supermercado / snacks',
    'Tapas / aperitivo',
  ],
  activitiesDesc: [
    'Entradas museo',
    'Tour guiado',
    'Free tour',
    'Visita monumento',
    'Alquiler bicicletas',
    'Pase turístico',
  ],
  excursionsDesc: [
    'Excursión de día completo',
    'Excursión en barco / catamarán',
    'Parque temático / atracciones',
    'Parque acuático / spa',
    'Concierto / espectáculo / teatro',
    'Entrada mirador / teleférico',
    'Snorkel / buceo / kayak',
    'Safari / ruta 4x4 / quad',
    'Ocio nocturno / fiesta / bar',
    'Cine / bolera / escape room',
  ],
  otherDesc: [
    'Tarjeta SIM / eSIM',
    'Seguro de viaje',
    'Recuerdos y regalos',
    'Compras',
    'Farmacia',
    'Lavandería',
    'Consigna de equipaje',
  ],
};

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function buildPlaceSuggestions(days: Record<string, DayEntry>): string[] {
  const userPlaces: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    const norm = normalizeText(clean);
    if (!seen.has(norm)) {
      seen.add(norm);
      userPlaces.push(clean);
    }
  };

  // Prioritize places the user already typed in their calendar (most recent first)
  const sortedEntries = Object.values(days).sort((a, b) => b.date.localeCompare(a.date));
  for (const entry of sortedEntries) {
    pushUnique(entry.to);
    pushUnique(entry.from);
    if (entry.extraRoutes) {
      for (const stop of entry.extraRoutes) {
        pushUnique(stop.to);
        pushUnique(stop.from);
      }
    }
    pushUnique(entry.flightTo ?? '');
    pushUnique(entry.flightFrom ?? '');
    pushUnique(entry.carTo ?? '');
    pushUnique(entry.carFrom ?? '');
    pushUnique(entry.publicTransportTo ?? '');
    pushUnique(entry.publicTransportFrom ?? '');
    pushUnique(entry.transportTo ?? '');
    pushUnique(entry.transportFrom ?? '');
    pushUnique(entry.hotelTo ?? '');
    pushUnique(entry.hotelFrom ?? '');
    pushUnique(entry.foodTo ?? '');
    pushUnique(entry.foodFrom ?? '');
    pushUnique(entry.activitiesTo ?? '');
    pushUnique(entry.activitiesFrom ?? '');
    pushUnique(entry.excursionsTo ?? '');
    pushUnique(entry.excursionsFrom ?? '');
    pushUnique(entry.otherTo ?? '');
    pushUnique(entry.otherFrom ?? '');
  }

  for (const city of POPULAR_PLACES) {
    pushUnique(city);
  }

  return userPlaces;
}

export function buildConceptSuggestions(
  days: Record<string, DayEntry>,
  field: keyof typeof CATEGORY_PRESETS,
): string[] {
  const items: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    const norm = normalizeText(clean);
    if (!seen.has(norm)) {
      seen.add(norm);
      items.push(clean);
    }
  };

  const sortedEntries = Object.values(days).sort((a, b) => b.date.localeCompare(a.date));
  for (const entry of sortedEntries) {
    pushUnique(entry[field]);
  }

  for (const preset of CATEGORY_PRESETS[field]) {
    pushUnique(preset);
  }

  return items;
}
