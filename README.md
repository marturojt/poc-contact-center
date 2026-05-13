# POC Contact Center IA

Demo web de agentes de IA para contact center. Cinco casos de uso, tres verticales de negocio (Seguros / Banca / Telco), dos canales (voz WebRTC y texto SSE) y panel de administración con métricas en tiempo real.

> La documentación completa del proyecto está en [`apps/web/README.md`](apps/web/README.md).

## Estructura del repositorio

```
poc-contact-center/
├── apps/
│   └── web/          # Aplicación Next.js 16 (único app del monorepo)
├── .env.example      # Variables de entorno de referencia
├── CLAUDE.md         # Guía de arquitectura para Claude Code
└── README.md         # Este archivo
```

## Setup rápido

Requiere Node.js 20+, PostgreSQL local y una API Key de OpenAI.

```bash
# 1. Crear la base de datos (psql o HeidiSQL)
#    CREATE DATABASE contact_center_poc;

# 2. Instalar dependencias
cd apps/web
npm install

# 3. Configurar variables de entorno
cp ../../.env.example .env
# → Editar .env: DATABASE_URL y OPENAI_API_KEY

# 4. Migrar y sembrar datos de demo
npm run db:migrate
npm run db:seed

# 5. Arrancar
npm run dev
# → http://localhost:3000
```

## Rutas principales

| URL | Descripción |
|-----|-------------|
| `/call` | Demo de llamada — selector de cliente, modo voz/texto, transcript |
| `/ringing` | Pantalla de llamada entrante (outbound simulado) |
| `/admin/dashboard` | KPIs: volumen, distribución, NPS |
| `/admin/transcripts` | Historial de conversaciones |
| `/admin/outbound` | Programar campañas salientes |

## Clientes demo

La autenticación pide el ID de cliente y la fecha de nacimiento (`DD/MM/AAAA`).

| ID | Nombre | Nacimiento | Vertical | Detalle |
|----|--------|------------|----------|---------|
| `BAM-001` | Juan Pérez López | 15/03/1985 | Banca | Tarjeta Oro |
| `BAM-002` | Ana García Morales | 22/07/1990 | Banca | Cuenta Nómina — trámite en proceso |
| `BAM-003` | Carlos Rodríguez Vega | 08/11/1978 | Banca | Tarjeta Platinum |
| `SEG-001` | María López Hernández | 30/06/1982 | Seguros | GMM — siniestro en revisión |
| `SEG-002` | Roberto Díaz Fuentes | 14/02/1975 | Seguros | Auto — siniestro en peritaje |
| `SEG-003` | Laura Martínez Cruz | 05/09/1993 | Seguros | Seguro de Vida |
| `TEL-001` | Miguel Torres Sánchez | 20/12/1988 | Telco | Celular — portabilidad en proceso |
| `TEL-002` | Patricia Ruiz Acosta | 18/04/1995 | Telco | Fibra Hogar 500 Mbps |
| `TEL-003` | Fernando Castillo Ramos | 25/08/1970 | Telco | Plan Empresarial |

## Casos de uso

1. **IVR conversacional** — autenticación por ID + fecha de nacimiento, enrutamiento por intención
2. **Consultas de estado** — saldo, corte/pago, tracking de siniestro, estatus de trámite
3. **Citas** — agendar, reagendar, confirmar, cancelar
4. **Outbound** — programar campaña (NPS, recordatorio, confirmación) y recibir la "llamada"
5. **Actualización de datos** — teléfono, correo, domicilio, beneficiarios

## Modo voz

Requiere micrófono. El servidor crea un token efímero vía OpenAI Realtime API GA (`gpt-realtime`) y hace de proxy para el intercambio SDP WebRTC. La conexión de audio se establece directo entre el navegador y OpenAI.

## Fase 2 — CTI

Las capas `lib/agents/` y `lib/tools/` son canal-agnósticas. Para integrar Asterisk (ARI/AudioSocket), bastará un adaptador que traduzca el canal SIP al runtime existente sin tocar la lógica de los agentes.
