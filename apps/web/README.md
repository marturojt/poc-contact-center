# POC Contact Center IA

Demostración de un contact center multicanal impulsado por IA. Cubre tres verticales de negocio (Seguros, Banca, Telco) con cinco casos de uso, dos canales de atención (voz y texto) y un panel de administración con métricas en tiempo real.

## Casos de uso demostrados

| # | Caso | Agente | Canal |
|---|------|--------|-------|
| 1 | Consulta de saldo, fecha de corte/pago, estado de trámite, tracking de siniestro | `status_agent` | Voz y Texto |
| 2 | IVR conversacional con autenticación (ID cliente + fecha de nacimiento) | `router` | Voz y Texto |
| 3 | Agendado, reagendado, confirmación y cancelación de citas | `appointment_agent` | Voz y Texto |
| 4 | Campañas outbound simuladas (recordatorio de pago, NPS, confirmación) | `outbound_agent` | Voz |
| 5 | Actualización de datos (domicilio, teléfono, correo, beneficiarios) | `data_update_agent` | Voz y Texto |

## Tech stack

| Capa | Tecnología |
|------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Lenguaje | TypeScript 5 |
| Base de datos | PostgreSQL + Prisma 7 (adapter PrismaPg) |
| IA — Voz | OpenAI Realtime API GA (`gpt-realtime`) vía WebRTC |
| IA — Texto | OpenAI Chat Completions (`gpt-5.4`) con tool-calling y streaming SSE |
| UI | React 19, Tailwind CSS v4 |
| Gráficas | Recharts 3 |
| Scheduler | node-cron (outbound jobs) |

## Arquitectura de agentes

```
Router (autenticación + detección de intención)
  ├─ authenticate_customer  ──► status_agent       (saldo, trámites, siniestros)
  └─ transfer_to_agent      ──► appointment_agent  (citas)
                            ──► data_update_agent  (actualización de datos)
                            ──► outbound_agent     (campañas salientes)
```

Todos los agentes comparten `escalate_to_human` y `end_call`. El router siempre es el primer punto de contacto.

## Flujo de canales

### Voz (WebRTC)

```
Browser  ──POST /api/realtime/session──►  Server  ──clientSecrets.create()──►  OpenAI
Browser  ──POST /api/realtime/sdp    ──►  Server  ──POST /v1/realtime (SDP)──►  OpenAI
                                    (proxy server-side: evita headers de extensiones)
Browser  ◄── DataChannel events ────────────────────────────────────────────  OpenAI
Browser  ──POST /api/tools/[name] ──►  Server  (ejecuta herramienta → BD)
```

El servidor hace de proxy para el intercambio SDP, evitando que extensiones del navegador inyecten headers incompatibles (p.ej. `openai-beta: realtime=v1`).

### Texto (Chat Completions + SSE)

```
Browser  ──POST /api/chat──►  Server  ──streaming Chat Completions──►  OpenAI
                   ◄── SSE stream (tokens + tool results) ──────────────────
```

Ambos canales usan los mismos system prompts (`lib/agents/`) y herramientas (`lib/tools/`).

## Setup

### Requisitos

- Node.js 20+
- PostgreSQL (local; no requiere Docker)
- API Key de OpenAI

### Pasos

```bash
# 1. Crear la base de datos
#    En psql o HeidiSQL:
CREATE DATABASE contact_center_poc;

# 2. Configurar variables de entorno
cd apps/web
cp ../../.env.example .env
# Editar .env: DATABASE_URL y OPENAI_API_KEY

# 3. Migrar y sembrar datos de demo
npm run db:migrate
npm run db:seed

# 4. Arrancar
npm run dev
# → http://localhost:3000
```

### Variables de entorno

| Variable | Descripción | Default |
|----------|-------------|---------|
| `DATABASE_URL` | Cadena de conexión PostgreSQL | — |
| `OPENAI_API_KEY` | API key de OpenAI | — |
| `OPENAI_REALTIME_MODEL` | Modelo de voz (Realtime GA) | `gpt-realtime` |
| `OPENAI_TEXT_MODEL` | Modelo de texto (Chat Completions) | `gpt-5.4` |
| `NEXT_PUBLIC_APP_URL` | URL pública de la app | `http://localhost:3000` |

## Comandos de desarrollo

```bash
npm run dev          # servidor de desarrollo en :3000
npm run build        # build de producción
npx tsc --noEmit     # verificación de tipos sin emitir

npm run db:migrate   # aplicar migraciones Prisma
npm run db:seed      # cargar los 9 clientes de demo + slots + jobs
npm run db:reset     # reset de BD + re-seed
npm run db:studio    # Prisma Studio en el navegador
```

## Clientes de demo

El seed carga 9 clientes, 3 por vertical. La autenticación requiere el **ID de cliente** y la **fecha de nacimiento** en formato `DD/MM/AAAA`.

### Banca

| ID | Nombre | Fecha de nacimiento | Producto |
|----|--------|---------------------|----------|
| `BAM-001` | Juan Pérez López | 15/03/1985 | Tarjeta Oro |
| `BAM-002` | Ana García Morales | 22/07/1990 | Cuenta Nómina Premium — trámite cancelación en proceso |
| `BAM-003` | Carlos Rodríguez Vega | 08/11/1978 | Tarjeta Platinum |

### Seguros

| ID | Nombre | Fecha de nacimiento | Producto |
|----|--------|---------------------|----------|
| `SEG-001` | María López Hernández | 30/06/1982 | GMM — siniestro hospitalización `EN_REVISION` |
| `SEG-002` | Roberto Díaz Fuentes | 14/02/1975 | Auto — siniestro choque `PERITAJE_PROGRAMADO` |
| `SEG-003` | Laura Martínez Cruz | 05/09/1993 | Seguro de Vida |

### Telco

| ID | Nombre | Fecha de nacimiento | Producto |
|----|--------|---------------------|----------|
| `TEL-001` | Miguel Torres Sánchez | 20/12/1988 | Plan Celular Pro — portabilidad `EN_PROCESO` |
| `TEL-002` | Patricia Ruiz Acosta | 18/04/1995 | Plan Hogar Fibra 500 Mbps |
| `TEL-003` | Fernando Castillo Ramos | 25/08/1970 | Plan Empresarial 5 líneas |

## Páginas

| Ruta | Descripción |
|------|-------------|
| `/` | Redirige a `/call` |
| `/call` | UI principal: selector de cliente, modo voz/texto, panel de transcript |
| `/ringing` | Pantalla de llamada entrante (outbound simulado) |
| `/admin/dashboard` | KPIs: volumen, distribución por vertical/agente/canal, NPS |
| `/admin/transcripts` | Historial de conversaciones con filtros |
| `/admin/transcripts/[id]` | Detalle de conversación: turnos + timeline de eventos |
| `/admin/outbound` | Programador de campañas outbound |

## API Routes

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/realtime/session` | Crea token efímero (`ek_`) para la sesión WebRTC |
| `POST` | `/api/realtime/sdp` | Proxy SDP offer → OpenAI → devuelve SDP answer |
| `POST` | `/api/tools/[name]` | Ejecuta una herramienta (canal voz, via DataChannel) |
| `POST` | `/api/chat` | Loop de agente con streaming SSE (canal texto) |
| `GET` | `/api/outbound/ring` | SSE: notifica llamada entrante al cliente |
| `POST` | `/api/outbound/jobs` | Programa un OutboundJob |
| `GET` | `/api/admin/kpis` | Métricas agregadas para el dashboard |
| `GET` | `/api/admin/customers` | Lista de clientes demo |
| `GET` | `/api/admin/transcripts` | Lista de conversaciones |
| `GET` | `/api/admin/transcripts/[id]` | Detalle de conversación |
| `GET` | `/api/admin/export` | Exporta conversaciones a CSV |

## Flujo outbound simulado

1. Desde `/admin/outbound`, programa un `OutboundJob` con `scheduledAt` en el futuro.
2. El scheduler (`lib/scheduler/outboundScheduler.ts`, poll cada 15 s) detecta el job, lo marca `RINGING` y emite un evento SSE.
3. La página `/call` escucha en `/api/outbound/ring?customerId=…`. Al recibir el evento navega a `/ringing`.
4. El usuario "acepta" y se conecta con el `outbound_agent`, que ya tiene el contexto de la campaña.

## Herramientas disponibles (17)

Definidas en `lib/tools/schemas.ts`. Cada herramienta declara un array `agents` que funciona como whitelist.

| Categoría | Herramientas |
|-----------|-------------|
| Auth | `authenticate_customer` |
| Status | `get_account_status`, `get_policy_status`, `get_claim_status`, `get_procedure_status` |
| Citas | `get_available_slots`, `book_appointment`, `reschedule_appointment`, `cancel_appointment`, `confirm_appointment` |
| Datos | `update_address`, `update_phone`, `update_email`, `update_beneficiaries` |
| Outbound | `submit_nps_response`, `confirm_outbound_action`, `reject_outbound_action` |
| Control | `transfer_to_agent`, `escalate_to_human`, `end_call` |
