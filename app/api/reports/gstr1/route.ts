import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getGstr1Report } from "@/lib/export/gstr1";
import { buildGstr1Workbook } from "@/lib/export/gstr1-excel";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const format = searchParams.get("format") || "json";

  if (!from || !to) return NextResponse.json({ error: "from and to query params are required" }, { status: 400 });

  const report = await getGstr1Report(supabase, user.id, from, to);

  if (format === "excel") {
    const buffer = await buildGstr1Workbook(report);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="gstr1-${from}-to-${to}.xlsx"`,
      },
    });
  }

  return NextResponse.json(report);
}
