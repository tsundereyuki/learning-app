import { swagger } from "@elysiajs/swagger";

// Keep API documentation metadata separate from middleware and route wiring.
export const createOpenApiPlugin = () =>
  swagger({
    path: "/docs",
    documentation: {
      info: {
        title: "Thai AI Study API",
        description: "Production API for Thai-First AI Learning Application",
        version: "1.0.0",
      },
      tags: [
        { name: "System", description: "Health and readiness checks" },
        { name: "Meta", description: "Metadata and limits" },
        { name: "Auth", description: "Authentication and session management" },
        { name: "User", description: "User profile and consent" },
        { name: "Home", description: "Home dashboard feed" },
        { name: "Sources", description: "Document and image sources" },
        { name: "Materials", description: "AI-generated study materials" },
        { name: "Jobs", description: "Background async processing jobs" },
        { name: "Chat", description: "Tutor conversations and messaging" },
        { name: "Study", description: "Flashcards and quiz study sessions" },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
  });
