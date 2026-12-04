export interface DayOpeningHours {
  dayIndex: number; // 0 = Domenica, 1 = Lunedì, ..., 6 = Sabato
  dayName: string;
  shortName: string;
  isClosed: boolean;
  displayHours: string;
  intervals: Array<{ open: string; close: string }>;
}

export type BookingMoment = 'pranzo' | 'aperitivo' | 'cena' | 'dopo_cena';

export interface BookingMomentOption {
  id: BookingMoment;
  label: string;
  timeRangeLabel: string;
}

export const BOOKING_MOMENT_OPTIONS: BookingMomentOption[] = [
  { id: 'pranzo', label: 'Pranzo', timeRangeLabel: '12:00 – 14:00' },
  { id: 'aperitivo', label: 'Aperitivo', timeRangeLabel: '18:30 – 20:30' },
  { id: 'cena', label: 'Cena', timeRangeLabel: '19:00 – 22:30' },
  { id: 'dopo_cena', label: 'Dopo Cena', timeRangeLabel: '21:30 – chiusura' },
];

/**
 * Orari ufficiali Dock 71 Cantù:
 * - Lunedì: Chiuso
 * - Martedì: 12:00 – 14:30, 18:30 – 00:00
 * - Mercoledì: 12:00 – 14:30, 18:30 – 00:00
 * - Giovedì: 12:00 – 14:30, 18:30 – 00:00
 * - Venerdì: 12:00 – 14:30, 18:30 – 00:00
 * - Sabato: 18:30 – 01:00
 * - Domenica: 12:00 – 14:30, 18:30 – 00:00
 */
export const WEEKLY_OPENING_HOURS: DayOpeningHours[] = [
  {
    dayIndex: 1,
    dayName: 'Lunedì',
    shortName: 'Lun',
    isClosed: true,
    displayHours: 'Chiuso',
    intervals: [],
  },
  {
    dayIndex: 2,
    dayName: 'Martedì',
    shortName: 'Mar',
    isClosed: false,
    displayHours: '12:00 – 14:30, 18:30 – 00:00',
    intervals: [
      { open: '12:00', close: '14:30' },
      { open: '18:30', close: '00:00' },
    ],
  },
  {
    dayIndex: 3,
    dayName: 'Mercoledì',
    shortName: 'Mer',
    isClosed: false,
    displayHours: '12:00 – 14:30, 18:30 – 00:00',
    intervals: [
      { open: '12:00', close: '14:30' },
      { open: '18:30', close: '00:00' },
    ],
  },
  {
    dayIndex: 4,
    dayName: 'Giovedì',
    shortName: 'Gio',
    isClosed: false,
    displayHours: '12:00 – 14:30, 18:30 – 00:00',
    intervals: [
      { open: '12:00', close: '14:30' },
      { open: '18:30', close: '00:00' },
    ],
  },
  {
    dayIndex: 5,
    dayName: 'Venerdì',
    shortName: 'Ven',
    isClosed: false,
    displayHours: '12:00 – 14:30, 18:30 – 00:00',
    intervals: [
      { open: '12:00', close: '14:30' },
      { open: '18:30', close: '00:00' },
    ],
  },
  {
    dayIndex: 6,
    dayName: 'Sabato',
    shortName: 'Sab',
    isClosed: false,
    displayHours: '18:30 – 01:00',
    intervals: [{ open: '18:30', close: '01:00' }],
  },
  {
    dayIndex: 0,
    dayName: 'Domenica',
    shortName: 'Dom',
    isClosed: false,
    displayHours: '12:00 – 14:30, 18:30 – 00:00',
    intervals: [
      { open: '12:00', close: '14:30' },
      { open: '18:30', close: '00:00' },
    ],
  },
];

// Slot ogni 30 minuti per ciascuna fascia di servizio (con sovrapposizioni intenzionali)
const LUNCH_SLOTS = ['12:00', '12:30', '13:00', '13:30', '14:00'];
const APERITIVO_SLOTS = ['18:30', '19:00', '19:30', '20:00', '20:30'];
const CENA_SLOTS = ['19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30'];
const DOPO_CENA_STANDARD_SLOTS = ['21:30', '22:00', '22:30', '23:00', '23:30'];
const DOPO_CENA_SATURDAY_SLOTS = [...DOPO_CENA_STANDARD_SLOTS, '00:00', '00:30'];

const EVENING_SLOTS_UNTIL_MIDNIGHT = [
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
  '22:00',
  '22:30',
  '23:00',
  '23:30',
];
const SATURDAY_SLOTS = [...EVENING_SLOTS_UNTIL_MIDNIGHT, '00:00', '00:30'];
const STANDARD_DAY_SLOTS = [...LUNCH_SLOTS, ...EVENING_SLOTS_UNTIL_MIDNIGHT];

function parseDateDayOfWeek(dateStr: string): number | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [year, month, day] = parts;
  const d = new Date(year, month - 1, day);
  return Number.isNaN(d.getTime()) ? null : d.getDay();
}

export function isDateClosed(dateStr: string): boolean {
  const dow = parseDateDayOfWeek(dateStr);
  return dow === 1; // Lunedì chiuso
}

export function isMomentAvailableOnDate(dateStr: string, moment: BookingMoment): boolean {
  const dow = parseDateDayOfWeek(dateStr);
  if (dow === 1) return false; // Lunedì chiuso
  if (moment === 'pranzo' && dow === 6) return false; // Sabato aperto solo dalle 18:30
  return true;
}

export function getBookingMomentLabel(moment?: string): string {
  const found = BOOKING_MOMENT_OPTIONS.find((m) => m.id === moment);
  return found ? found.label : moment || '';
}

export function getBookingTimeSlotsForDate(
  dateStr: string,
  moment?: BookingMoment | ''
): string[] {
  const dow = parseDateDayOfWeek(dateStr);
  if (dow === 1) return []; // Lunedì chiuso

  if (moment === 'pranzo') {
    return dow === 6 ? [] : LUNCH_SLOTS;
  }
  if (moment === 'aperitivo') {
    return APERITIVO_SLOTS;
  }
  if (moment === 'cena') {
    return CENA_SLOTS;
  }
  if (moment === 'dopo_cena') {
    return dow === 6 ? DOPO_CENA_SATURDAY_SLOTS : DOPO_CENA_STANDARD_SLOTS;
  }

  if (dow === 6) return SATURDAY_SLOTS; // Sabato 18:30 - 01:00 (ultimo slot 00:30)
  return STANDARD_DAY_SLOTS; // Mar-Ven & Dom: 12:00 - 14:30 (ultimo 14:00), 18:30 - 00:00 (ultimo 23:30)
}

export function getDefaultOpenDate(): string {
  const now = new Date();
  if (now.getDay() === 1) {
    now.setDate(now.getDate() + 1);
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getValidTimeSlotForDate(
  dateStr: string,
  currentSlot?: string,
  moment?: BookingMoment | ''
): string {
  if (moment === '') return '';
  const slots = getBookingTimeSlotsForDate(dateStr, moment);
  if (slots.length === 0) return '';
  if (currentSlot && slots.includes(currentSlot)) return currentSlot;

  const preferredByMoment: Partial<Record<BookingMoment, string>> = {
    pranzo: '12:30',
    aperitivo: '19:00',
    cena: '20:30',
    dopo_cena: '22:00',
  };
  const preferred = moment ? preferredByMoment[moment] : '20:30';
  if (preferred && slots.includes(preferred)) return preferred;
  return slots[0];
}
