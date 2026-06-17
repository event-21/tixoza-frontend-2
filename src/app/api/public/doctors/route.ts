import { NextResponse } from "next/server";
import { db } from "../../../../server/database";

export async function GET() {
  try {
    const doctors = await db.findMany("Doctor", {
      where: { status: "active" },
      orderBy: { name: "asc" },
      take: 20,
    });

    return NextResponse.json({ data: doctors });
  } catch (err) {
    console.error("Public doctors GET error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
