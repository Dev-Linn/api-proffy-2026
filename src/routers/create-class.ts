import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import z from "zod"
import { db } from "../database/client.ts"
import { classes } from "../database/schema.ts"
import { checkRequestJWT } from "../routes/hooks/check-request-jwt.ts"
import { getAuthenticatedUserFromRequest } from "../utils/get-authenticated-user-from-request.ts"

export const createClassRouter: FastifyPluginAsyncZod = async (server) => {
    server.post("/classes", {
        preHandler: [checkRequestJWT],
        schema: {
            tags: ["Aulas"],
            summary: "Criar aula",
            description: "Envia 401 com corpo vazio se o token estiver ausente, inválido ou expirado.",
            security: [{ tokenHeader: [] }, { tokenCookie: [] }],
            body: z.object({
                subject: z.string().trim().min(1),
                cost: z.number().nonnegative()
            }),
            response: {
                201: z.object({ classId: z.uuid(), userId: z.uuid() }),
                401: z.undefined().describe("Autenticação necessária")
            }
        }
    }, async (request, reply) => {
        const user = getAuthenticatedUserFromRequest(request)
        const { subject, cost } = request.body
        const [createdClass] = await db.insert(classes).values({
            subject,
            cost: String(cost),
            userId: user.sub
        }).returning({ classId: classes.id, userId: classes.userId })

        return reply.code(201).send(createdClass)
    })
}
