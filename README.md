# POC Contact Center IA

Demo web de agentes de IA para contact center. Cinco casos de uso, tres verticales (Seguros / Banca / Telco), voz y texto.

## Requisitos previos

- Node.js 20+
- npm 10+
- Docker Desktop (para PostgreSQL)
- Clave de API de OpenAI con acceso a Realtime API

## Setup rápido

```bash
# 1. Levantar base de datos
docker compose up -d

# 2. Instalar dependencias
cd apps/web
npm install

# 3. Configurar variables de entorno
cp ../../.env.example .env
# Editar .env y agregar tu OPENAI_API_KEY

# 4. Migrar y poblar la BD
npx prisma migrate dev --name init
npm run db:seed

# 5. Iniciar el servidor de desarrollo
npm run dev
```

Abre http://localhost:3000

## Rutas principales

| URL | Descripción |
|---|---|
| `/call` | Demo de llamada (voz/texto) |
| `/ringing` | Pantalla de llamada entrante outbound |
| `/admin/dashboard` | KPIs y métricas |
| `/admin/transcripts` | Historial de conversaciones |
| `/admin/outbound` | Programar llamadas salientes |

## Clientes demo disponibles

### Banca
- `BAM-001` — Juan Pérez López (DOB: 1985-03-15)
- `BAM-002` — Ana García Morales (DOB: 1990-07-22)
- `BAM-003` — Carlos Rodríguez Vega (DOB: 1978-11-08)

### Seguros
- `SEG-001` — María López Hernández (DOB: 1982-06-30) — póliza + siniestro activo
- `SEG-002` — Roberto Díaz Fuentes (DOB: 1975-02-14) — auto + siniestro en peritaje
- `SEG-003` — Laura Martínez Cruz (DOB: 1993-09-05) — póliza de vida

### Telco
- `TEL-001` — Miguel Torres Sánchez (DOB: 1988-12-20) — portabilidad en proceso
- `TEL-002` — Patricia Ruiz Acosta (DOB: 1995-04-18) — fibra hogar
- `TEL-003` — Fernando Castillo Ramos (DOB: 1970-08-25) — plan empresarial

## Casos de uso a demostrar

1. **Consultas de estado** — saldo, fecha de corte/pago, tracking de siniestro, estatus de trámite
2. **IVR conversacional** — autenticación (ID + fecha nacimiento) + enrutamiento por intención
3. **Citas** — agendar, reagendar, confirmar, cancelar
4. **Outbound** — programar NPS/recordatorio desde `/admin/outbound`, recibir "llamada" en `/call`
5. **Actualización de datos** — teléfono, correo, domicilio, beneficiarios (seguros)

## Modo voz

Requiere micrófono y clave de OpenAI Realtime API. El servidor emite un token efímero; el navegador conecta por WebRTC directamente a OpenAI.

## Fase 2 (CTI)

La capa `apps/web/lib/agents/` y `lib/tools/` es canal-agnóstica. Para integrar Asterisk (ARI/AudioSocket), bastará un adaptador que traduzca el canal SIP al runtime existente.
