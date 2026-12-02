import fastifySwagger from "@fastify/swagger"
import fastify from "fastify"
import { jsonSchemaTransform, serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod"
import cors from "@fastify/cors"
import fastifyCookie from '@fastify/cookie'
import { env } from "./utils/env.ts"
import scalarAPIReference from "@scalar/fastify-api-reference"
import { createUserRouter } from "./routers/create-users.ts"
import { createSessionRouter } from "./routers/create-session.ts"
import { createClassRouter } from "./routers/create-class.ts"

const server = fastify({
    logger: {
        transport: {
            target: "pino-pretty",
            options: {
                translateTime: "HH:MM:ss Z",
                ignore: "pid, hostname"
            }
        }
    }
}).withTypeProvider<ZodTypeProvider>()

server.register(fastifySwagger, {
    openapi: {
        info: {
            title: "Proffy API",
            version: "1.0.0"
        },
        components: {
            securitySchemes: {
                tokenHeader: { type: "apiKey", in: "header", name: "Authorization" },
                tokenCookie: { type: "apiKey", in: "cookie", name: "token" }
            }
        }
    },
    transform: jsonSchemaTransform
})

server.register(cors, {
    origin: env.WEB_ORIGIN ?? "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", 'Authorization', 'X-Platform'],
    credentials: true
})

server.register(fastifyCookie, {
    secret: env.COOKIE_SECRET
})

server.register(scalarAPIReference, {
    routePrefix: "/docs"
})

server.setValidatorCompiler(validatorCompiler)
server.setSerializerCompiler(serializerCompiler)

server.register(createUserRouter)
server.register(createSessionRouter)
server.register(createClassRouter)

server.listen({ port: 3333 }).then(() => {
    console.log("HTTP server is running")
})