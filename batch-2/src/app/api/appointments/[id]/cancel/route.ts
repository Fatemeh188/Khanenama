import { ok } from "@/lib/api-handler";
import { authedMutation } from "@/modules/auth/api";
import { getAppointmentService } from "@/modules/appointment/container";

export const dynamic = "force-dynamic";

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    const a = await (await getAppointmentService()).cancel(user, (await params).id);
    return ok({ status: a.status });
  });
