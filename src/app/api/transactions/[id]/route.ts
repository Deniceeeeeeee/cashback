import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("transactions").delete().eq("public_id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return DELETE(request, context);
}
