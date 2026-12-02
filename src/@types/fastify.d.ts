import type { JWTPayload } from "../routes/hooks/check-request-jwt.ts"

declare module "fastify" {
    interface FastifyRequest {
        user?: JWTPayload
    }
}
