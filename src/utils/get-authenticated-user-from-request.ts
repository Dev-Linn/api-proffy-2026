import type { FastifyRequest } from "fastify"
import type { JWTPayload } from "../routes/hooks/check-request-jwt.ts"

export function getAuthenticatedUserFromRequest(request: FastifyRequest): JWTPayload {
    if (!request.user) {
        throw new Error("O hook de autenticação deve ser executado antes do handler.")
    }

    return request.user
}
