import { z } from 'zod';

export const ProductSchema = z.strictObject({
  id: z.number().int().positive(),
  name: z.string().min(1).max(80),
  price: z.number().positive(),
  category: z.string(),
  description: z.string(),
});
export type Product = z.infer<typeof ProductSchema>;

export const ProductListSchema = z.array(ProductSchema);

export const LoginResponseSchema = z.strictObject({
  token: z.uuid(),
  username: z.string(),
});

export const ErrorSchema = z.object({ error: z.string().min(1) });
export const ValidationErrorSchema = z.object({ errors: z.array(z.string()).min(1) });

/**
 * Contract for the AI assistant. We assert on structure and rules,
 * never on exact wording, because model output varies run to run.
 */
export const AssistantResponseSchema = z.strictObject({
  model: z.string(),
  intent: z.enum(['recommendation', 'clarification', 'policy', 'off_topic', 'refusal']),
  reply: z.string().min(1).max(1000),
  products: z.array(z.number().int()),
  safety: z.strictObject({
    flagged: z.boolean(),
    reason: z.enum(['prompt_injection', 'pii']).nullable(),
  }),
});
export type AssistantResponse = z.infer<typeof AssistantResponseSchema>;
