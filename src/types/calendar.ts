export type TripColor = 'blue' | 'emerald' | 'amber' | 'violet' | 'slate';
export type TextScale = 'normal' | 'large' | 'xlarge';

export type TransportCategoryKey = 'flight' | 'car' | 'publicTransport' | 'transport';

export interface RouteStop {
  from: string;
  to: string;
}

export interface TransportLeg {
  id: string;
  category: TransportCategoryKey;
  desc: string;
  price: number | null;
  from?: string;
  to?: string;
  link?: string;
  departureTime?: string; // HH:MM
  arrivalDate?: string; // YYYY-MM-DD
  arrivalTime?: string; // HH:MM
}

export interface DayEntry {
  date: string; // YYYY-MM-DD
  quickNote: string;
  from: string;
  to: string;
  extraRoutes?: RouteStop[];
  peopleCount?: number;
  travelers?: string[];
  flightDesc: string;
  flightPrice: number | null;
  flightFrom?: string;
  flightTo?: string;
  flightLink?: string;
  flightDepartureTime?: string;
  flightArrivalDate?: string;
  flightArrivalTime?: string;
  carDesc: string;
  carPrice: number | null;
  carFrom?: string;
  carTo?: string;
  carLink?: string;
  carDepartureTime?: string;
  carArrivalDate?: string;
  carArrivalTime?: string;
  publicTransportDesc: string;
  publicTransportPrice: number | null;
  publicTransportFrom?: string;
  publicTransportTo?: string;
  publicTransportLink?: string;
  publicTransportDepartureTime?: string;
  publicTransportArrivalDate?: string;
  publicTransportArrivalTime?: string;
  transportDesc: string;
  transportPrice: number | null;
  transportFrom?: string;
  transportTo?: string;
  transportLink?: string;
  transportDepartureTime?: string;
  transportArrivalDate?: string;
  transportArrivalTime?: string;
  extraTransports?: TransportLeg[];
  hotelDesc: string;
  hotelPrice: number | null;
  hotelFrom?: string;
  hotelTo?: string;
  hotelLink?: string;
  hotelCheckIn?: string;
  hotelCheckOut?: string;
  hotelGroupId?: string;
  hotelPricingMode?: 'total' | 'per_night';
  foodDesc: string;
  foodPrice: number | null;
  foodFrom?: string;
  foodTo?: string;
  foodLink?: string;
  activitiesDesc: string;
  activitiesPrice: number | null;
  activitiesFrom?: string;
  activitiesTo?: string;
  activitiesLink?: string;
  excursionsDesc: string;
  excursionsPrice: number | null;
  excursionsFrom?: string;
  excursionsTo?: string;
  excursionsLink?: string;
  otherDesc: string;
  otherPrice: number | null;
  otherFrom?: string;
  otherTo?: string;
  otherLink?: string;
  notes: string;
  updatedAt: string;
}

export interface Trip {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  color: TripColor;
  peopleCount?: number;
  travelers?: string[];
}

export interface NotificationSettings {
  enabled: boolean;
  time: string; // HH:MM
  lastNotifiedDate: string | null;
}

export interface CalendarState {
  version: 1;
  budget: number;
  peopleCount: number;
  brlPerEur?: number;
  showBrl?: boolean;
  days: Record<string, DayEntry>;
  trips: Trip[];
  theme: 'light' | 'dark';
  textScale?: TextScale;
  cellTextScale?: TextScale;
  notifications: NotificationSettings;
}

export interface MonthDescriptor {
  id: string; // YYYY-MM
  year: number;
  month: number; // 1-12
  name: string;
  shortName: string;
}

export type ExpenseCategoryKey =
  | 'flightPrice'
  | 'carPrice'
  | 'publicTransportPrice'
  | 'transportPrice'
  | 'hotelPrice'
  | 'foodPrice'
  | 'activitiesPrice'
  | 'excursionsPrice'
  | 'otherPrice';

export interface CategoryBreakdown {
  key: ExpenseCategoryKey;
  label: string;
  total: number;
  colorClass: string;
  barHex: string;
}
