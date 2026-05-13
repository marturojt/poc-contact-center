import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { addDays, subDays } from "date-fns";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  const now = new Date();

  // ─── BANCA customers ──────────────────────────────────────────────────────
  const banca1 = await prisma.customer.upsert({
    where: { customerId: "BAM-001" },
    update: {},
    create: {
      vertical: "BANCA",
      customerId: "BAM-001",
      name: "Juan Pérez López",
      dob: new Date("1985-03-15"),
      phone: "5551234567",
      email: "juan.perez@email.com",
      address: "Av. Insurgentes Sur 1234, Col. Del Valle, CDMX, 03100",
    },
  });

  await prisma.account.upsert({
    where: { customerId: banca1.id },
    update: {},
    create: {
      customerId: banca1.id,
      product: "Tarjeta Oro Banamex",
      balance: 1250.75,
      creditLimit: 25000,
      cutDate: addDays(now, 12),
      paymentDate: addDays(now, 17),
      status: "ACTIVO",
    },
  });

  const banca2 = await prisma.customer.upsert({
    where: { customerId: "BAM-002" },
    update: {},
    create: {
      vertical: "BANCA",
      customerId: "BAM-002",
      name: "Ana García Morales",
      dob: new Date("1990-07-22"),
      phone: "5559876543",
      email: "ana.garcia@correo.mx",
      address: "Calle Reforma 456, Col. Centro, Guadalajara, Jalisco, 44100",
    },
  });

  await prisma.account.upsert({
    where: { customerId: banca2.id },
    update: {},
    create: {
      customerId: banca2.id,
      product: "Cuenta Nómina Premium",
      balance: 8420.00,
      creditLimit: null,
      cutDate: null,
      paymentDate: null,
      status: "ACTIVO",
    },
  });

  await prisma.procedure.upsert({
    where: { trackingCode: "TRM-2024-001" },
    update: {},
    create: {
      customerId: banca2.id,
      trackingCode: "TRM-2024-001",
      type: "Cancelación de tarjeta",
      status: "EN_PROCESO",
      statusHistory: [
        { status: "SOLICITADO", date: subDays(now, 5).toISOString(), note: "Solicitud recibida" },
        { status: "EN_PROCESO", date: subDays(now, 2).toISOString(), note: "En revisión por el área de cancelaciones" },
      ],
    },
  });

  const banca3 = await prisma.customer.upsert({
    where: { customerId: "BAM-003" },
    update: {},
    create: {
      vertical: "BANCA",
      customerId: "BAM-003",
      name: "Carlos Rodríguez Vega",
      dob: new Date("1978-11-08"),
      phone: "5554445566",
      email: "c.rodriguez@gmail.com",
      address: "Blvd. Manuel Ávila Camacho 789, Naucalpan, Estado de México, 53370",
    },
  });

  await prisma.account.upsert({
    where: { customerId: banca3.id },
    update: {},
    create: {
      customerId: banca3.id,
      product: "Tarjeta Platinum",
      balance: 15800.50,
      creditLimit: 80000,
      cutDate: addDays(now, 5),
      paymentDate: addDays(now, 20),
      status: "ACTIVO",
    },
  });

  // ─── SEGUROS customers ────────────────────────────────────────────────────
  const seg1 = await prisma.customer.upsert({
    where: { customerId: "SEG-001" },
    update: {},
    create: {
      vertical: "SEGUROS",
      customerId: "SEG-001",
      name: "María López Hernández",
      dob: new Date("1982-06-30"),
      phone: "5553334444",
      email: "maria.lopez@hotmail.com",
      address: "Calle Hidalgo 321, Col. Obrera, Monterrey, Nuevo León, 64010",
    },
  });

  await prisma.policy.upsert({
    where: { customerId: seg1.id },
    update: {},
    create: {
      customerId: seg1.id,
      policyNumber: "POL-MX-2022-8821",
      type: "Gastos Médicos Mayores",
      status: "VIGENTE",
      premium: 3200.00,
      startDate: new Date("2022-01-01"),
      endDate: new Date("2025-12-31"),
      beneficiaries: [
        { name: "Roberto López García", relation: "Esposo", percentage: 70 },
        { name: "Sofía López Hernández", relation: "Hija", percentage: 30 },
      ],
    },
  });

  await prisma.claim.upsert({
    where: { trackingCode: "SIN-2024-0892" },
    update: {},
    create: {
      customerId: seg1.id,
      trackingCode: "SIN-2024-0892",
      type: "Hospitalización",
      status: "EN_REVISION",
      description: "Hospitalización por apendicitis — 3 días en Hospital Ángeles",
      statusHistory: [
        { status: "RECIBIDO", date: subDays(now, 10).toISOString(), note: "Siniestro registrado" },
        { status: "EN_REVISION", date: subDays(now, 7).toISOString(), note: "Documentos bajo revisión" },
      ],
    },
  });

  const seg2 = await prisma.customer.upsert({
    where: { customerId: "SEG-002" },
    update: {},
    create: {
      vertical: "SEGUROS",
      customerId: "SEG-002",
      name: "Roberto Díaz Fuentes",
      dob: new Date("1975-02-14"),
      phone: "5557778899",
      email: "rdiaz@empresa.com",
      address: "Av. Paseo de la Reforma 1000, Lomas de Chapultepec, CDMX, 11000",
    },
  });

  await prisma.policy.upsert({
    where: { customerId: seg2.id },
    update: {},
    create: {
      customerId: seg2.id,
      policyNumber: "POL-MX-2021-4456",
      type: "Auto",
      status: "VIGENTE",
      premium: 8500.00,
      startDate: new Date("2021-06-01"),
      endDate: new Date("2025-05-31"),
      beneficiaries: [],
    },
  });

  await prisma.claim.upsert({
    where: { trackingCode: "SIN-2024-1201" },
    update: {},
    create: {
      customerId: seg2.id,
      trackingCode: "SIN-2024-1201",
      type: "Accidente vehicular",
      status: "PERITAJE_PROGRAMADO",
      description: "Choque menor en estacionamiento — daños en defensa trasera",
      statusHistory: [
        { status: "RECIBIDO", date: subDays(now, 3).toISOString(), note: "Reporte de siniestro recibido" },
        { status: "PERITAJE_PROGRAMADO", date: subDays(now, 1).toISOString(), note: "Peritaje programado" },
      ],
    },
  });

  const seg3 = await prisma.customer.upsert({
    where: { customerId: "SEG-003" },
    update: {},
    create: {
      vertical: "SEGUROS",
      customerId: "SEG-003",
      name: "Laura Martínez Cruz",
      dob: new Date("1993-09-05"),
      phone: "5552223333",
      email: "laura.mc@gmail.com",
      address: "Calle Madero 567, Col. Centro Histórico, Puebla, Pue., 72000",
    },
  });

  await prisma.policy.upsert({
    where: { customerId: seg3.id },
    update: {},
    create: {
      customerId: seg3.id,
      policyNumber: "POL-MX-2023-9932",
      type: "Vida",
      status: "VIGENTE",
      premium: 1800.00,
      startDate: new Date("2023-03-01"),
      endDate: new Date("2043-03-01"),
      beneficiaries: [
        { name: "Miguel Martínez López", relation: "Padre", percentage: 50 },
        { name: "Elena Cruz Vargas", relation: "Madre", percentage: 50 },
      ],
    },
  });

  // ─── TELCO customers ──────────────────────────────────────────────────────
  const tel1 = await prisma.customer.upsert({
    where: { customerId: "TEL-001" },
    update: {},
    create: {
      vertical: "TELCO",
      customerId: "TEL-001",
      name: "Miguel Torres Sánchez",
      dob: new Date("1988-12-20"),
      phone: "5556667777",
      email: "miguel.torres@gmail.com",
      address: "Av. Universidad 2000, Col. Copilco, CDMX, 04360",
    },
  });

  await prisma.account.upsert({
    where: { customerId: tel1.id },
    update: {},
    create: {
      customerId: tel1.id,
      product: "Plan Celular Pro Unlimited",
      balance: 0,
      creditLimit: null,
      cutDate: addDays(now, 8),
      paymentDate: addDays(now, 15),
      status: "ACTIVO",
    },
  });

  await prisma.procedure.upsert({
    where: { trackingCode: "TRM-TEL-2024-045" },
    update: {},
    create: {
      customerId: tel1.id,
      trackingCode: "TRM-TEL-2024-045",
      type: "Portabilidad de número",
      status: "EN_PROCESO",
      statusHistory: [
        { status: "SOLICITADO", date: subDays(now, 4).toISOString(), note: "Solicitud de portabilidad iniciada" },
        { status: "EN_PROCESO", date: subDays(now, 2).toISOString(), note: "En proceso con el operador origen" },
      ],
    },
  });

  const tel2 = await prisma.customer.upsert({
    where: { customerId: "TEL-002" },
    update: {},
    create: {
      vertical: "TELCO",
      customerId: "TEL-002",
      name: "Patricia Ruiz Acosta",
      dob: new Date("1995-04-18"),
      phone: "5558889900",
      email: "paty.ruiz@outlook.com",
      address: "Calle Allende 876, Col. Sta. Clara, Ecatepec, Edo. Méx., 55000",
    },
  });

  await prisma.account.upsert({
    where: { customerId: tel2.id },
    update: {},
    create: {
      customerId: tel2.id,
      product: "Plan Hogar Fibra 500 Mbps",
      balance: 450.00,
      creditLimit: null,
      cutDate: addDays(now, 20),
      paymentDate: addDays(now, 25),
      status: "ACTIVO",
    },
  });

  const tel3 = await prisma.customer.upsert({
    where: { customerId: "TEL-003" },
    update: {},
    create: {
      vertical: "TELCO",
      customerId: "TEL-003",
      name: "Fernando Castillo Ramos",
      dob: new Date("1970-08-25"),
      phone: "5551112233",
      email: "fernando.c@empresa.mx",
      address: "Blvd. Adolfo López Mateos 456, León, Guanajuato, 37000",
    },
  });

  await prisma.account.upsert({
    where: { customerId: tel3.id },
    update: {},
    create: {
      customerId: tel3.id,
      product: "Plan Empresarial 5 líneas",
      balance: 2100.00,
      creditLimit: null,
      cutDate: addDays(now, 2),
      paymentDate: addDays(now, 10),
      status: "ACTIVO",
    },
  });

  // ─── Available slots ──────────────────────────────────────────────────────
  const slotData = [
    // SEGUROS — PERITAJE
    ...Array.from({ length: 5 }).map((_, i) => ({
      vertical: "SEGUROS" as const,
      serviceType: "PERITAJE",
      dateTime: addDays(now, i + 1),
      location: "Taller Autorizado CDMX — Insurgentes Sur 2375",
    })),
    // SEGUROS — ASESORÍA
    ...Array.from({ length: 4 }).map((_, i) => ({
      vertical: "SEGUROS" as const,
      serviceType: "ASESORÍA",
      dateTime: addDays(now, i + 2),
      location: "Sucursal Centro — Madero 18, CDMX",
    })),
    // BANCA — SUCURSAL
    ...Array.from({ length: 5 }).map((_, i) => ({
      vertical: "BANCA" as const,
      serviceType: "SUCURSAL",
      dateTime: addDays(now, i + 1),
      location: "Sucursal Insurgentes — Insurgentes Norte 423",
    })),
    // TELCO — INSTALACIÓN
    ...Array.from({ length: 5 }).map((_, i) => ({
      vertical: "TELCO" as const,
      serviceType: "INSTALACIÓN",
      dateTime: addDays(now, i + 2),
      location: "Domicilio del cliente",
    })),
  ];

  for (const s of slotData) {
    await prisma.availableSlot.create({ data: { ...s, capacityLeft: 3 } });
  }

  // ─── Outbound jobs (demo) ─────────────────────────────────────────────────
  await prisma.outboundJob.create({
    data: {
      customerId: banca3.id,
      type: "PAYMENT_REMINDER",
      context: { amount: "$15,800.50", dueDate: addDays(now, 5).toISOString().split("T")[0] },
      scheduledAt: addDays(now, 1),
      status: "PENDING",
    },
  });

  await prisma.outboundJob.create({
    data: {
      customerId: tel2.id,
      type: "NPS",
      context: { serviceType: "Instalación fibra óptica" },
      scheduledAt: addDays(now, 1),
      status: "PENDING",
    },
  });

  console.log("✓ Seed complete:");
  console.log("  - 3 clientes Banca (BAM-001, BAM-002, BAM-003)");
  console.log("  - 3 clientes Seguros (SEG-001, SEG-002, SEG-003)");
  console.log("  - 3 clientes Telco (TEL-001, TEL-002, TEL-003)");
  console.log("  - Slots disponibles por vertical");
  console.log("  - 2 OutboundJobs de demo");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
