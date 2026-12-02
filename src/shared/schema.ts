import { z } from "zod";
const line = z.string().trim().min(1).max(1600);
export const submission = z.strictObject({
  prompt: z.string().trim().min(1).max(12000),
  intention: z.string().trim().max(600).optional(),
  cible: z.string().trim().max(120).optional(),
});
export const feedback = z.strictObject({
  intent: line,
  analysis: line,
  recommendations: z.array(line).max(4),
  learning_takeaway: line,
  clarifying_question: line.nullable(),
});
export type Feedback = z.infer<typeof feedback>;
export type Submission = z.infer<typeof submission>;
