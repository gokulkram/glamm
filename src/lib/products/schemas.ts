import { z } from "zod";

export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter a product name.").max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(150)
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and hyphens only."),
  categoryId: z.string().min(1, "Choose a category."),
  description: z.string().trim().min(10, "Add a longer description.").max(5000),
  price: z.coerce.number().positive("Enter a price greater than 0."),
  fileFormat: z.string().trim().min(1, "Enter a file format, e.g. PDF.").max(20),
  previewUrl: z
    .string()
    .trim()
    .url("Enter a valid URL.")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : undefined)),
  isPublished: z
    .string()
    .optional()
    .transform((v) => v === "on"),
});

export type FieldErrors = Record<string, string[]>;
