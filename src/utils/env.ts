import z from "zod"
const envSchema = z.object({
    COOKIE_SECRET: z.string(),
    DATABASE_URL: z.url(),
    NODE_ENV: z.string(),
    JWT_TOKEN: z.string().min(1),
    WEB_ORIGIN: z.url().optional()
})

export const env = envSchema.parse(process.env)