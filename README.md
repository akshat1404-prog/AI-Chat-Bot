# AI-Powered Real-Time Chatbot (Java Spring Boot + Next.js + MongoDB)

**Project Lead & Admin:** Akshat

A full-stack AI chatbot application tailored for **Java Spring Boot** developers, featuring:

- **Backend:** Java 21, Spring Boot 3.4, Spring Security (JWT), Spring Data MongoDB, WebSockets (STOMP) + SSE Streaming, Caffeine Cache, Bucket-style Rate Limiting, and OpenAPI/Swagger UI.
- **Frontend:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4, native `<dialog>` modals, and `color-scheme: light dark` theming.
- **AI Integration:** OpenAI Chat Completions API via Spring `RestClient`, with a built-in **Demo Mode** fallback when `OPENAI_API_KEY` is not set.

## Quick Start

### 1. Start MongoDB
```bash
docker compose up -d mongodb
```
*(Or point `MONGODB_URI` to your MongoDB Atlas cluster.)*

### 2. Run the Spring Boot Backend
```bash
cd backend
mvn spring-boot:run
```
- API runs at `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Optional: set `OPENAI_API_KEY` before running to enable live GPT responses.

### 3. Run the Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your browser. The **first user** registered automatically receives the `ADMIN` role so you can test the **Analytics** dashboard right away.
