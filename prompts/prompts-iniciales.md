# Prompts utilizados — Ejercicio Kanban Endpoints
**Alumno:** Marcos Benavent Colomo  
**Rama:** backend-MBC  

---

## 1. Análisis inicial de la codebase

**Herramienta:** Cursor Agent  
**Prompt:**
Eres un experto arquitecto de sistemas con experiencia en ATS. Analiza toda 
la codebase y dime:
1. Estructura de carpetas del proyecto
2. Stack tecnológico (backend, frontend, ORM, etc.)
3. Endpoints ya existentes
4. Modelo de datos Prisma: tablas y relaciones clave
5. Cómo está configurada la conexión a base de datos

---

## 2. Contrato OpenAPI

**Herramienta:** Cursor Agent  
**Prompt:**
Crea el fichero backend/openapi/openapi.yaml con el contrato OpenAPI 3.0.0 
para los dos nuevos endpoints del proyecto LTI:

GET /positions/{positionId}/candidates
- Parámetro: positionId (integer, requerido)
- Response 200: array de objetos con fullName (string), 
  currentInterviewStep (string, nombre del paso), averageScore (number|null)
- Response 404: { error: string }
- Response 400: { error: string }

PUT /candidates/{candidateId}/stage
- Parámetro: candidateId (integer, requerido)
- Body: { applicationId: integer, interviewStepId: integer }
- Response 200: { message: string, application: { id: integer, currentInterviewStep: string } }
- Response 404: { error: string }
- Response 400: { error: string }

Incluye en la descripción que este fichero es el contrato y que cualquier 
cambio debe reflejarse en los validadores TypeScript.
Usa $ref para reutilizar schemas de error.

@codebase

**Resultado:** Creado backend/openapi/openapi.yaml con schemas reutilizables 
via $ref, parámetros en components.parameters, y servidor apuntando a localhost:3010.

---

## 3. Tests unitarios de servicios

**Herramienta:** Cursor Agent  
**Prompt:**
Crea tests unitarios Jest para los dos servicios nuevos siguiendo el patrón 
de tests existentes en el proyecto:

Para el servicio que obtiene candidatos por posición:
- Test: posición no encontrada → lanza error 404
- Test: posición sin candidatos → devuelve array vacío
- Test: posición con candidatos → devuelve fullName, currentInterviewStep (nombre del paso) y averageScore
- Test: candidatos con score null → averageScore es null

Para el servicio que actualiza la fase del candidato:
- Test: application no existe → lanza error 404
- Test: application no pertenece al candidato → lanza error 404
- Test: actualización válida → devuelve la application actualizada con el nuevo interviewStep

Usa mocks de Prisma con jest.mock. Sigue exactamente el patrón de los 
ficheros *.test.ts existentes en el proyecto. Añade expect.assertions(N) 
en los tests que verifican que se lanza un error.

@codebase

**Resultado:** 7 tests pasando. Creados positionCandidatesService.ts, 
candidateStageService.ts, errors.ts (NotFoundError) y los ficheros 
__tests__ correspondientes con expect.assertions en tests de error.

---

## 4. Schema Prisma: Application, InterviewStep e Interview

**Herramienta:** Cursor Agent  
**Prompt:**
Muéstrame el contenido completo de backend/prisma/schema.prisma y explícame:
1. Cómo está modelada la relación entre Application, InterviewStep e Interview
2. Qué campo representa la fase actual del candidato
3. Qué campo representa la puntuación de cada entrevista

---

## 5. Tests de integración con Supertest

**Herramienta:** Cursor Agent  
**Prompt:**
Crea tests de integración con Supertest para los dos endpoints nuevos.

Para GET /positions/:id/candidates:
- Crea los fixtures necesarios en beforeEach con prisma (no uses IDs hardcodeados)
- Limpia los datos en afterEach
- Test happy path: 200 con array de candidatos
- Test posición inexistente: 404

Para PUT /candidates/:id/stage:
- Test happy path: 200 actualiza la fase correctamente  
- Test candidato inexistente: 404
- Test body incompleto: 400

Crea un helper disconnectPrismaOnce.ts que desconecte Prisma al final 
de los tests de forma segura (espera a que $disconnect() resuelva antes 
de marcar el flag como true).
Al final, documenta el prompt

@codebase

**Resultado:** Añadidos Supertest y rutas `kanbanRoutes` (GET y PUT).  
`index.ts` exporta `prisma`, omite `listen` si `NODE_ENV=test`. Helper  
`src/test/disconnectPrismaOnce.ts` y suite  
`src/__tests__/integration/kanban.integration.test.ts` (fixtures sin IDs fijos,  
cleanup en `afterEach`, 5 tests). Desconexión Prisma en `afterAll`.
