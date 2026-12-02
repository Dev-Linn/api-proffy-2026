import { verify } from "argon2"
import { eq } from "drizzle-orm"
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import jwt from "jsonwebtoken"
import z from "zod"
import { db } from "../database/client.ts"
import { users } from "../database/schema.ts"
import type { JWTPayload } from "../routes/hooks/check-request-jwt.ts"
import { env } from "../utils/env.ts"

const sessionDurationInSeconds = 60 * 60 * 24

export const createSessionRouter: FastifyPluginAsyncZod = async (server) => {
    server.post("/sessions", {
        schema: {
            tags: ["Auth"],
            summary: "Iniciar sessão",
            description: "Na web, o JWT é enviado em um cookie httpOnly. No mobile, é retornado no JSON.",
            headers: z.object({
                "x-platform": z.enum(["web", "mobile"]).optional()
            }),
            body: z.object({
                email: z.email(),
                password: z.string().min(1)
            }),
            response: {
                200: z.object({ token: z.string().optional() }),
                401: z.undefined().describe("Credenciais inválidas")
            }
        }
    }, async (request, reply) => {
        const { email, password } = request.body
        const [user] = await db.select({
            id: users.id,
            passwordHash: users.password,
            role: users.role
        }).from(users).where(eq(users.email, email)).limit(1)

        if (!user || !await verify(user.passwordHash, password)) {
            return reply.code(401).send()
        }

        const payload: JWTPayload = {
            sub: user.id,
            role: user.role ?? "student"
        }
        const token = jwt.sign(payload, env.JWT_TOKEN, { expiresIn: sessionDurationInSeconds })

        if (request.headers["x-platform"] === "web") {
            return reply.setCookie("token", token, {
                httpOnly: true,
                secure: env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/",
                maxAge: sessionDurationInSeconds
            }).code(200).send({})
        }

        return reply.code(200).send({ token })
    })
}
