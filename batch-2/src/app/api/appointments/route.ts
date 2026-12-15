import { ok } from "@/lib/api-handler";
import { HttpError, readJson, str } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { appointmentsEnabled, getAppointmentService } from "@/modules/appointment/container";

export const dynamic = "force-dynamic";

export const POST = (req: Request) =>
  authedMutation(req, async (user) => {
    if (!appointmentsEnabled()) throw new HttpError(503, "رزرو بازدید در حالت نمایشی فعال نیست.");
    const b = await readJson(req, 2048);
    const a = await (await getAppointmentService()).request(user, str(b.propertyId, 64), b.startsAt, str(b.note, 400));
    return ok({ id: a.id, status: a.status }, 201);
  });
