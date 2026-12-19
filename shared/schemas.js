import { z } from "zod";
import { sensitive } from "./rules.js";
const clean = z
    .string()
    .trim()
    .min(1)
    .max(800)
    .refine((x) => !sensitive.test(x) && !/[<>\x00-\x08]/.test(x)),
  code = z.enum(["EH", "EG", "SU", "AN", "WR", "ET"]),
  language = z.enum(["en", "hi", "or", "bn", "sat"]),
  grade = z.number().int().min(1).max(12);
export const HouseholdCreate = z
  .object({
    code,
    terrain: z.enum(["hill_forest", "island", "desert"]),
    language,
    consent: z.literal(true),
    share: z.boolean(),
  })
  .strict();
export const ChatRequest = z
  .object({
    message: clean,
    mode: z.enum(["auto", "tutor", "farm", "health", "safety", "civic"]),
    code,
    language,
    grade,
    full: z.boolean().optional(),
  })
  .strict();
export const CardOutput = z
  .object({
    language: z.string(),
    emergency: z.boolean(),
    summary_line: z.string().max(200),
    steps: z
      .array(
        z
          .object({
            text: z.string().max(160),
            icon: z.enum(
              "water food medicine hospital shelter walk boat bus document phone school seed warning home money ear eye map book".split(
                " ",
              ),
            ),
          })
          .strict(),
      )
      .min(1)
      .max(3),
    avoid: z.string().array().max(3),
    carry: z.string().array().max(6),
    contact: z
      .object({ name: z.string(), type: z.string(), details: z.string() })
      .strict(),
    action_cards: z
      .array(
        z
          .object({
            label: z.string(),
            route: z.string().regex(/^\/[^/]|^tel:112$/),
          })
          .strict(),
      )
      .max(3),
    disclaimer: z.string(),
    confidence: z.enum(["low", "medium", "high"]),
    escalate: z.boolean(),
    audio_script: z.string().max(600),
    source_chunk_ids: z.number().int().array(),
  })
  .strict();
export const AlertInput = z
  .object({
    id: z.string().uuid(),
    code,
    event: clean,
    severity: z.enum(["moderate", "minor", "severe", "extreme"]),
    urgency: clean,
    certainty: clean,
    effective: z.string().datetime({ offset: true }),
    expires: z.string().datetime({ offset: true }),
    source: clean,
    instruction: clean,
  })
  .strict();
export const JourneyQuery = z
  .object({
    code,
    from: clean,
    to: clean,
    access: z.boolean(),
    start: z.number().min(0).max(1439).optional(),
  })
  .strict();
const event = {
  key: z.string().uuid(),
  at: z.number().int().nonnegative(),
  code,
};
const eventKinds = {
  attendance: {
    code: z.string().regex(/^[A-F0-9]{6}$/),
    count: z.number().int().min(0).max(80),
    total: z.number().int().min(1).max(80),
  },
  appointment: {
    facility: z.number().int().min(1).max(24),
    slot: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    method: z.enum(["ASHA worker", "In person", "Teleconsultation"]),
    specialty: clean,
  },
  checkin: { status: z.literal("safe") },
  sos: { region: code },
  assistance: {
    route: z.number().int().min(1).max(12),
    date: z.string().date(),
  },
  status: {
    trip: z.string().regex(/^\d{1,2}-\d{1,4}-\d{4}-\d{2}-\d{2}$/),
    status: z.enum(["Delayed", "Departed", "Cancelled", "Arrived"]),
  },
  feedback: { answer: z.enum(["Yes", "No", "Partly"]), module: clean },
  diary: {
    kind: z.enum(["Expense", "Yield", "Input"]),
    amount: z.number().nonnegative(),
  },
  learning: {
    lesson: z.number().int().min(1).max(24),
    minutes: z.number().min(0),
    score: z.number().int().min(0).max(5).optional(),
  },
};
export const SyncBatch = z
  .array(
    z.discriminatedUnion(
      "type",
      Object.entries(eventKinds).map(([type, shape]) =>
        z
          .object({
            ...event,
            type: z.literal(type),
            data: z.object(shape).strict(),
          })
          .strict(),
      ),
    ),
  )
  .max(50);
export const PlotInput = z
  .object({
    name: clean,
    polygon: z
      .array(
        z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)]),
      )
      .min(3)
      .max(200),
    crop: clean,
    date: z.string().date(),
    irrigation: clean,
    soil: z.string().max(100),
  })
  .strict();
