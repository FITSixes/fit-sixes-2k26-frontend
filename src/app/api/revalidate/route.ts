import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

const ALLOWED_TAGS = new Set([
  "landing",
  "event-config",
  "winners",
  "partners",
  "media",
  "stats",
  "announcements",
] as const);

type AllowedTag = typeof ALLOWED_TAGS extends Set<infer T> ? T : never;

function isAllowedTag(tag: unknown): tag is AllowedTag {
  return typeof tag === "string" && ALLOWED_TAGS.has(tag as AllowedTag);
}

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.REVALIDATION_SECRET;
  const providedSecret = request.headers.get("x-revalidation-secret");

  if (!expectedSecret || providedSecret !== expectedSecret) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Invalid or missing revalidation secret.",
        },
      },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_BODY",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("tags" in body) ||
    !Array.isArray(body.tags) ||
    body.tags.length === 0 ||
    !body.tags.every(isAllowedTag)
  ) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_TAGS",
          message:
            "Body must be { tags: string[] } containing one or more allowed cache tags.",
        },
      },
      { status: 400 },
    );
  }

  const tags = Array.from(new Set(body.tags));
  for (const tag of tags) {
    revalidateTag(tag, "max");
  }

  return NextResponse.json({ revalidated: true, tags }, { status: 200 });
}
