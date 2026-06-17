import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../server/database";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");

    if (!slug) {
      return NextResponse.json({ message: "Missing slug parameter" }, { status: 400 });
    }

    const content = await db.findOne("Content", {
      where: { slug, status: "published" },
    });

    if (!content) {
      return NextResponse.json({ data: null }, { status: 404 });
    }

    return NextResponse.json({ data: content });
  } catch (err) {
    console.error("Public content GET error:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
