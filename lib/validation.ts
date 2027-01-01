import { z } from "zod";

export const PHONE_REGEX = /^[+]?[0-9]{7,15}$/;

export const requiredPhoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .regex(PHONE_REGEX, "Please enter a valid phone number (7–15 digits)");

export const optionalPhoneSchema = z
  .string()
  .trim()
  .regex(PHONE_REGEX, "Please enter a valid phone number (7–15 digits)")
  .optional()
  .or(z.literal(""));

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128),
  phone: optionalPhoneSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: requiredPhoneSchema,
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  fullName: z.string().trim().min(2, "Full name is required").max(80),
  street: z.string().trim().min(4, "Street address is required").max(160),
  city: z.string().trim().min(2, "City is required").max(80),
  postalCode: z.string().trim().min(3, "Postal code is required").max(20),
  country: z.string().trim().min(2).max(80).default("United States"),
  phone: optionalPhoneSchema,
  isDefault: z.boolean().optional().default(false),
});

export const addToCartSchema = z.object({
  productId: z.number().int().positive(),
  size: z.string().trim().min(1).max(20).default("One Size"),
  quantity: z.number().int().min(1).max(99).default(1),
});

export const mergeCartSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.number().int().positive(),
        size: z.string().trim().min(1).max(20).default("One Size"),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .max(50),
});

export const updateCartQtySchema = z.object({
  size: z.string().trim().min(1).max(20).default("One Size"),
  quantity: z.number().int().min(0).max(99),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2, "Please add a short title").max(100),
  comment: z.string().trim().min(5, "Please share a few words about this item").max(1000),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(1, "Enter a promo code").max(32),
  subtotal: z.number().min(0),
});

export const checkoutOrderSchema = z.object({
  shippingName: z.string().trim().min(2, "Recipient name is required").max(80),
  shippingAddress: z.string().trim().min(4, "Street address is required").max(160),
  shippingCity: z.string().trim().min(2, "City is required").max(80),
  shippingPostal: z.string().trim().min(3, "Postal code is required").max(20),
  shippingCountry: z.string().trim().min(2).max(80).default("United States"),
  paymentMethod: z.enum(["card", "cod", "paypal"]).default("card"),
  couponCode: z.string().trim().max(32).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        id: z.number().int().positive(),
        size: z.string().trim().min(1).max(20).default("One Size"),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .optional(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export const adminProductSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens"),
  category: z.enum(["shoes", "t-shirts", "pant-shirts", "bags"]),
  price: z.number().positive().max(99999),
  description: z.string().trim().min(10).max(2000),
  imageUrl: z.string().trim().min(1).max(500),
  sizes: z.string().trim().min(1).max(120).default("One Size"),
  stock: z.number().int().min(0).max(10000),
  featured: z.boolean().default(false),
});

export const orderStatusSchema = z.object({
  status: z.enum(["confirmed", "processing", "shipped", "delivered", "cancelled"]),
});
