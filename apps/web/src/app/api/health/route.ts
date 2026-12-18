import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ems-web",
    timestamp: new Date().toISOString(),
  });
}
