import { ok } from "@/lib/api-handler";
import { readJson, str } from "@/lib/http";
import { authedMutation } from "@/modules/auth/api";
import { getAppointmentService } from "@/modules/appointment/container";

export const dynamic = "force-dynamic";

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  authedMutation(req, async (user) => {
    const b = await readJson(req, 1024);
    const a = await (await getAppointmentService()).respond(user, (await params).id, b.decision, str(b.note, 400));
    return ok({ status: a.status });
  });
