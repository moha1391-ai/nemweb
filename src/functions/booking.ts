// Booking: the public booking page (anyone) and the owner's setup and overview (portal).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { audit } from "@/server/audit";
import { HttpError, requestInfo, requireCustomer } from "@/server/request";
import { customerModules, getOwnedSite } from "@/server/sites";
import {
  bookingByToken,
  bookingConfigSchema,
  cancelAsOwner,
  cancelByToken,
  getBookingConfig,
  listOwnerBookings,
  makeBooking,
  markBookingsSeen,
  publicAvailability,
  publicBookingInfo,
  saveBookingConfig,
  unseenBookings,
} from "@/server/booking";

const slug = z.string().min(1).max(80);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const id = z.string().uuid();

/* ---------- Public ---------- */

export const getBookingPage = createServerFn({ method: "GET" })
  .validator(z.object({ slug }))
  .handler(async ({ data }) => publicBookingInfo(data.slug));

export const getBookingTimes = createServerFn({ method: "GET" })
  .validator(z.object({ slug, serviceId: id, staffId: id.nullable(), day }))
  .handler(async ({ data }) => publicAvailability(data.slug, data.serviceId, data.staffId, data.day));

export const bookTime = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug,
      serviceId: id,
      staffId: id.nullable(),
      start: z.number().int(),
      name: z.string().max(120),
      email: z.string().max(200),
      phone: z.string().max(30),
      note: z.string().max(1000),
      website: z.string().max(200),
    }),
  )
  .handler(async ({ data }) => makeBooking(data, requestInfo().ip));

const token = z.string().min(10).max(200);

export const getBookingByToken = createServerFn({ method: "GET" })
  .validator(z.object({ token }))
  .handler(async ({ data }) => bookingByToken(data.token));

export const cancelBooking = createServerFn({ method: "POST" })
  .validator(z.object({ token }))
  .handler(async ({ data }) => cancelByToken(data.token));

/* ---------- Portal ---------- */

async function ownSite(siteId: string) {
  const session = await requireCustomer();
  const row = await getOwnedSite(session.user.id, siteId);
  if (!row) throw new HttpError(404, "Hjemmesiden findes ikke.");
  return { session, row };
}

export const portalBookingConfig = createServerFn({ method: "GET" })
  .validator(z.object({ siteId: z.string().min(4).max(64) }))
  .handler(async ({ data }) => {
    const { session, row } = await ownSite(data.siteId);
    const [config, modules] = await Promise.all([getBookingConfig(row.id), customerModules(session.user.id)]);
    return { config, unlocked: modules.includes("booking") };
  });

export const portalSaveBookingConfig = createServerFn({ method: "POST" })
  .validator(z.object({ siteId: z.string().min(4).max(64), config: bookingConfigSchema }))
  .handler(async ({ data }) => {
    const { session, row } = await ownSite(data.siteId);
    // Setting up is allowed without the plan; switching booking on for visitors is not.
    const unlocked = (await customerModules(session.user.id)).includes("booking");
    const res = await saveBookingConfig(row.id, { ...data.config, enabled: unlocked && data.config.enabled });
    return res;
  });

export const portalBookings = createServerFn({ method: "GET" })
  .validator(z.object({ past: z.boolean().default(false) }))
  .handler(async ({ data }) => {
    const { user } = await requireCustomer();
    const now = Date.now();
    const list = await listOwnerBookings(user.id, data.past ? { from: new Date(now - 90 * 86400_000), to: new Date(now) } : { from: new Date(now - 2 * 3600_000), to: new Date(now + 366 * 86400_000) });
    // Opening the page counts as seeing the new ones; the list still marks them this time.
    await markBookingsSeen(user.id);
    return { bookings: data.past ? list.reverse() : list };
  });

export const portalUnseenBookings = createServerFn({ method: "GET" }).handler(async () => {
  const { user } = await requireCustomer();
  return unseenBookings(user.id);
});

export const portalCancelBooking = createServerFn({ method: "POST" })
  .validator(z.object({ id, reason: z.string().max(500) }))
  .handler(async ({ data }) => {
    const session = await requireCustomer();
    if (!(await cancelAsOwner(session.user.id, data.id, data.reason.trim()))) throw new HttpError(404, "Bookingen findes ikke.");
    await audit({ actorId: session.user.id, actorRole: "customer", action: "booking.cancelled", targetType: "booking", targetId: data.id, ip: requestInfo().ip });
    return { ok: true };
  });
