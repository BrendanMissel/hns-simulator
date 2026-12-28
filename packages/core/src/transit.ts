import { z } from 'zod';
import { idPattern, systemIdPattern } from './id.ts';

export const idSchema = z.string().regex(idPattern, 'must be a prefixed ID such as msp:901');
export const timeSchema = z.int();
export const serviceDateSchema = z.iso.date();

export type Time = z.infer<typeof timeSchema>;

const lat = z.number().min(-90).max(90);
const lon = z.number().min(-180).max(180);
const share = z.number().min(0).max(1);

function isTimeZone(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

export const systemInfoSchema = z.object({
  id: z.string().regex(systemIdPattern, 'must be a system ID such as msp, without a colon'),
  name: z.string().min(1),
  timeZone: z.string().refine(isTimeZone, 'must be a time zone such as America/Chicago'),
  attribution: z.string(),
  termsUrl: z.url({ protocol: /^https?$/ }).exactOptional(),
  minPollSeconds: z.number().positive(),
});

export const stopSchema = z.object({
  id: idSchema,
  name: z.string(),
  lat,
  lon,
  stationId: idSchema.exactOptional(),
});

export const stationSchema = z.object({
  id: idSchema,
  name: z.string(),
  lat,
  lon,
  stopIds: z.array(idSchema),
  routeIds: z.array(idSchema),
});

export const routeSchema = z.object({
  id: idSchema,
  name: z.string(),
  mode: z.enum(['rail', 'rapidBus', 'bus', 'ferry', 'other']),
  countsAsStation: z.boolean(),
  color: z.templateLiteral(['#', z.string().regex(/^[0-9a-fA-F]{6}$/)]).exactOptional(),
  shapes: z.array(z.array(z.tuple([lat, lon]))),
});

export const callSchema = z.object({
  stopId: idSchema,
  arrive: timeSchema,
  depart: timeSchema,
  canBoard: z.boolean(),
  canAlight: z.boolean(),
});

export const tripSchema = z.object({
  id: idSchema,
  routeId: idSchema,
  headsign: z.string(),
  calls: z.array(callSchema),
});

export const timetableSchema = z.object({
  serviceDate: serviceDateSchema,
  validFrom: serviceDateSchema,
  validTo: serviceDateSchema,
  stops: z.array(stopSchema),
  stations: z.array(stationSchema),
  routes: z.array(routeSchema),
  trips: z.array(tripSchema),
});

export const liveCallSchema = z.object({
  arrive: timeSchema.exactOptional(),
  depart: timeSchema.exactOptional(),
  skipped: z.boolean(),
});

export const vehicleSchema = z.object({
  id: z.string(),
  lat,
  lon,
  asOf: timeSchema,
  tripId: idSchema.exactOptional(),
  routeId: idSchema.exactOptional(),
});

export const alertSchema = z.object({
  text: z.string(),
  routeIds: z.array(idSchema),
  stopIds: z.array(idSchema),
  from: timeSchema.exactOptional(),
  to: timeSchema.exactOptional(),
});

export const matchQualitySchema = z.object({
  tripsMatched: share,
  stopsMatched: share,
  usable: z.boolean(),
});

export type SystemInfo = z.infer<typeof systemInfoSchema>;
export type Stop = z.infer<typeof stopSchema>;
export type Station = z.infer<typeof stationSchema>;
export type Route = z.infer<typeof routeSchema>;
export type Call = z.infer<typeof callSchema>;
export type Trip = z.infer<typeof tripSchema>;
export type Timetable = z.infer<typeof timetableSchema>;
export type LiveCall = z.infer<typeof liveCallSchema>;
export type Vehicle = z.infer<typeof vehicleSchema>;
export type Alert = z.infer<typeof alertSchema>;
export type MatchQuality = z.infer<typeof matchQualitySchema>;
