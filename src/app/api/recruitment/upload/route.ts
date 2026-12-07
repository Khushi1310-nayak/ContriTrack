import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
  "application/msword", // .doc
];

// Simple in-memory IP upload throttling (10 uploads per 10 minutes per IP)
const uploadWindowMs = 10 * 60 * 1000;
const maxUploadsPerWindow = 10;
const uploadRateMap = new Map<string, { count: number; resetAt: number }>();

function isUploadRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = uploadRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    uploadRateMap.set(ip, { count: 1, resetAt: now + uploadWindowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > maxUploadsPerWindow;
}

function hasValidMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  if (mimeType === "application/msword") {
    return buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0;
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isUploadRateLimited(ip)) {
      return NextResponse.json(
        { success: false, error: "Too many upload attempts. Please wait a few minutes and try again." },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: "No file was uploaded." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: "File size exceeds 5MB limit. Please upload a smaller copy." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: "Unsupported file type. Only PDF and DOCX files are allowed." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidMagicBytes(buffer, file.type)) {
      return NextResponse.json(
        { success: false, error: "File contents do not match the declared PDF or Word format." },
        { status: 400 }
      );
    }

    const fileExt = path.extname(file.name) || (file.type === "application/pdf" ? ".pdf" : ".docx");
    const sanitizedBase = path.basename(file.name, fileExt).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
    const uniqueFileName = `${Date.now()}_${sanitizedBase}${fileExt}`;

    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const origin = new URL(req.url).origin;
    const protectedResumeUrl = `${origin}/api/recruitment/resume?path=${encodeURIComponent(uniqueFileName)}`;

    const ensurePrivateSupabaseBucket = async (url: string, key: string) => {
      const cleanUrl = url.replace(/\/$/, "");
      const checkRes = await fetch(`${cleanUrl}/storage/v1/bucket/resumes`, {
        headers: { Authorization: `Bearer ${key}` },
      });
      if (checkRes.ok) return;

      await fetch(`${cleanUrl}/storage/v1/bucket`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: "resumes",
          name: "resumes",
          public: false,
        }),
      });
    };

    if (supabaseUrl && supabaseServiceRole) {
      await ensurePrivateSupabaseBucket(supabaseUrl, supabaseServiceRole);
      const cleanUrl = supabaseUrl.replace(/\/$/, "");
      const uploadUrl = `${cleanUrl}/storage/v1/object/resumes/${uniqueFileName}`;

      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabaseServiceRole}`,
          "Content-Type": file.type,
          "x-upsert": "true",
        },
        body: buffer,
      });

      if (response.ok) {
        return NextResponse.json({
          success: true,
          fileName: file.name,
          resumeUrl: protectedResumeUrl,
          storageProvider: "SupabasePrivate",
        });
      }

      const errorText = await response.text();
      console.error("Supabase private storage rejected resume upload:", errorText);
      return NextResponse.json(
        { success: false, error: "Resume storage service rejected upload." },
        { status: 502 }
      );
    }

    const isServerless = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
    if (isServerless) {
      return NextResponse.json(
        { success: false, error: "Private resume storage is not configured in production." },
        { status: 503 }
      );
    }

    // Local development fallback outside public/ so files remain gated behind /api/recruitment/resume
    const privateUploadsDir = path.join(process.cwd(), "storage", "resumes");
    await fs.mkdir(privateUploadsDir, { recursive: true });
    await fs.writeFile(path.join(privateUploadsDir, uniqueFileName), buffer);

    return NextResponse.json({
      success: true,
      fileName: file.name,
      resumeUrl: protectedResumeUrl,
      storageProvider: "LocalPrivate",
    });
  } catch (error) {
    const err = error as Error;
    console.error("Recruitment resume upload error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to process resume upload." },
      { status: 500 }
    );
  }
}
