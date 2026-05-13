import { prisma } from "@/lib/db/prisma";
import type { Vertical } from "@/app/generated/prisma/client";

export async function list_available_slots(args: { serviceType: string; vertical: Vertical }) {
  const now = new Date();
  const twoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const slots = await prisma.availableSlot.findMany({
    where: {
      vertical: args.vertical,
      serviceType: args.serviceType,
      dateTime: { gte: now, lte: twoWeeks },
      capacityLeft: { gt: 0 },
    },
    orderBy: { dateTime: "asc" },
    take: 6,
  });

  if (slots.length === 0) return { slots: [], message: "No hay horarios disponibles en los próximos 14 días para este servicio." };

  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    slots: slots.map((s: any) => ({
      id: s.id as string,
      dateTime: (s.dateTime as Date).toISOString(),
      location: s.location as string,
      serviceType: s.serviceType as string,
    })),
  };
}

export async function list_customer_appointments(args: { customerId: string }) {
  const appointments = await prisma.appointment.findMany({
    where: {
      customerId: args.customerId,
      status: { in: ["AGENDADA", "CONFIRMADA", "REAGENDADA"] },
    },
    include: { slot: true },
    orderBy: { slot: { dateTime: "asc" } },
  });

  if (appointments.length === 0) return { appointments: [], message: "No tienes citas próximas." };

  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    appointments: appointments.map((a: any) => ({
      id: a.id as string,
      serviceType: a.serviceType as string,
      status: a.status as string,
      dateTime: (a.slot.dateTime as Date).toISOString(),
      location: a.slot.location as string,
    })),
  };
}

export async function book_appointment(args: {
  customerId: string;
  slotId: string;
  serviceType: string;
  notes?: string;
}) {
  const slot = await prisma.availableSlot.findUnique({ where: { id: args.slotId } });
  if (!slot || slot.capacityLeft <= 0) return { success: false, error: "El horario seleccionado ya no está disponible." };

  const [appointment] = await prisma.$transaction([
    prisma.appointment.create({
      data: {
        customerId: args.customerId,
        slotId: args.slotId,
        serviceType: args.serviceType,
        notes: args.notes,
        status: "AGENDADA",
      },
    }),
    prisma.availableSlot.update({
      where: { id: args.slotId },
      data: { capacityLeft: { decrement: 1 } },
    }),
  ]);

  return {
    success: true,
    appointmentId: appointment.id,
    dateTime: slot.dateTime.toISOString(),
    location: slot.location,
    serviceType: args.serviceType,
  };
}

export async function reschedule_appointment(args: { appointmentId: string; newSlotId: string }) {
  const appt = await prisma.appointment.findUnique({ where: { id: args.appointmentId }, include: { slot: true } });
  if (!appt) return { success: false, error: "Cita no encontrada." };

  const newSlot = await prisma.availableSlot.findUnique({ where: { id: args.newSlotId } });
  if (!newSlot || newSlot.capacityLeft <= 0) return { success: false, error: "El nuevo horario no está disponible." };

  await prisma.$transaction([
    prisma.appointment.update({ where: { id: args.appointmentId }, data: { slotId: args.newSlotId, status: "REAGENDADA" } }),
    prisma.availableSlot.update({ where: { id: args.newSlotId }, data: { capacityLeft: { decrement: 1 } } }),
    prisma.availableSlot.update({ where: { id: appt.slotId }, data: { capacityLeft: { increment: 1 } } }),
  ]);

  return {
    success: true,
    dateTime: newSlot.dateTime.toISOString(),
    location: newSlot.location,
  };
}

export async function cancel_appointment(args: { appointmentId: string; reason?: string }) {
  const appt = await prisma.appointment.findUnique({ where: { id: args.appointmentId } });
  if (!appt) return { success: false, error: "Cita no encontrada." };

  await prisma.$transaction([
    prisma.appointment.update({
      where: { id: args.appointmentId },
      data: { status: "CANCELADA", notes: args.reason ? `Cancelada: ${args.reason}` : undefined },
    }),
    prisma.availableSlot.update({ where: { id: appt.slotId }, data: { capacityLeft: { increment: 1 } } }),
  ]);

  return { success: true };
}

export async function confirm_appointment(args: { appointmentId: string }) {
  await prisma.appointment.update({
    where: { id: args.appointmentId },
    data: { status: "CONFIRMADA" },
  });
  return { success: true };
}
