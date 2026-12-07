import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getAuthenticatedUserFromRequest } from "@/lib/server-auth";

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._-]+$/;

function resolveContentType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (lower.endsWith(".doc")) return "application/msword";
  return "application/octet-stream";
}

export async function GET(request: NextRequest) {
  const authUser = await getAuthenticatedUserFromRequest(request);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!authUser.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const fileName = new URL(request.url).searchParams.get("path") || "";
  if (!fileName || !SAFE_FILENAME_REGEX.test(fileName) || fileName.includes("..")) {
    return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && supabaseServiceRole) {
    const cleanUrl = supabaseUrl.replace(/\/$/, "");
    const objectRes = await fetch(`${cleanUrl}/storage/v1/object/resumes/${fileName}`, {
      headers: { Authorization: `Bearer ${supabaseServiceRole}` },
    });
    if (objectRes.ok) {
      const arrayBuf = await objectRes.arrayBuffer();
      return new NextResponse(Buffer.from(arrayBuf), {
        status: 200,
        headers: {
          "Content-Type": resolveContentType(fileName),
          "Content-Disposition": `inline; filename="${fileName}"`,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  try {
    const localPath = path.join(process.cwd(), "storage", "resumes", fileName);
    const data = await fs.readFile(localPath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": resolveContentType(fileName),
        "Content-Disposition": `inline; filename="${fileName}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Resume file not found" }, { status: 404 });
  }
}
