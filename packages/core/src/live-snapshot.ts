import { z } from 'zod';
import {
  alertSchema,
  idSchema,
  liveCallSchema,
  matchQualitySchema,
  timeSchema,
  vehicleSchema,
} from './transit.ts';

function mapAsPairs<Key, WrittenKey, Value, WrittenValue>(
  key: z.ZodType<Key, WrittenKey>,
  value: z.ZodType<Value, WrittenValue>,
) {
  return z.codec(z.array(z.tuple([key, value])), z.instanceof(Map<Key, Value>), {
    decode: (pairs, context) => {
      const map = new Map(pairs);
      if (map.size !== pairs.length) {
        context.issues.push({ code: 'custom', message: 'has the same key twice', input: pairs });
      }
      return map;
    },
    encode: (map) => [...map],
  });
}

export const liveTripSchema = z.object({
  cancelled: z.boolean(),
  calls: mapAsPairs(z.int().min(0), liveCallSchema),
});

export const liveSnapshotSchema = z.object({
  asOf: timeSchema,
  trips: mapAsPairs(idSchema, liveTripSchema),
  vehicles: z.array(vehicleSchema),
  alerts: z.array(alertSchema),
  quality: matchQualitySchema,
});

export type LiveTrip = z.output<typeof liveTripSchema>;
export type LiveSnapshot = z.output<typeof liveSnapshotSchema>;

export function writeLiveSnapshot(snapshot: LiveSnapshot): string {
  return JSON.stringify(z.encode(liveSnapshotSchema, snapshot));
}

export function readLiveSnapshot(text: string): LiveSnapshot {
  return z.decode(liveSnapshotSchema, JSON.parse(text) as z.input<typeof liveSnapshotSchema>);
}
