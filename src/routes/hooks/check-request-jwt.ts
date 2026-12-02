import type { FastifyReply, FastifyRequest } from "fastify"
import jwt from "jsonwebtoken"
import z from "zod"
import { env } from "../../utils/env.ts"

const jwtPayloadSchema = z.object({
    sub: z.string().min(1),
    role: z.enum(["student", "teacher"])
})

export type JWTPayload = z.infer<typeof jwtPayloadSchema>

export async function checkRequestJWT(request: FastifyRequest, reply: FastifyReply) {
    const token = request.cookies.token ?? request.headers.authorization
    if (!token) {
        return reply.code(401).send()
    }

    try {
        const payload = jwt.verify(token, env.JWT_TOKEN)
        request.user = jwtPayloadSchema.parse(payload)
    } catch {
        return reply.code(401).send()
    }
}
