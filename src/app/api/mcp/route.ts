import { NextRequest, NextResponse } from "next/server";
import { ROOMS as SITE_ROOMS } from "@/data/rooms";
import { HOTEL_INFO } from "@/data/hotel-info";

interface McpRoom {
  id: string;
  slug: string;
  name: string;
  baseRateInr: number;
  occupancy: string;
  maxGuests: number;
  sizeSqFt: number;
}

const ROOMS: McpRoom[] = SITE_ROOMS.map((room) => ({
  id:
    room.slug === "deluxe-room"
      ? "deluxe"
      : room.slug === "executive-room"
        ? "executive"
        : "suite",
  slug: room.slug,
  name: room.name,
  baseRateInr: room.basePrice,
  occupancy: `${room.capacity.adults} Adults (Max ${room.capacity.maxGuests} Guests)`,
  maxGuests: room.capacity.maxGuests,
  sizeSqFt: room.sizeSqFt,
}));

const MEAL_ADDONS: Record<string, { label: string; perPersonInr: number }> = {
  EP: { label: "Room Only", perPersonInr: 0 },
  CP: { label: "Breakfast Included", perPersonInr: HOTEL_INFO.breakfastRatePerPerson || 150 },
  MAP: { label: "Breakfast + Dinner", perPersonInr: 450 },
  AP: { label: "All Meals", perPersonInr: 750 },
};

const EXTRA_BED_INR = 500;

const TOOLS = [
  {
    name: "get_room_tariffs",
    description:
      "Returns official room categories, base double-occupancy tariffs, meal add-ons (CP/MAP/AP), and child/extra-bed policies for Hotel Ambarish Grand Residency, Guwahati.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "calculate_stay_quote",
    description:
      "Calculates an exact estimated stay quote in INR based on room category, nights, guest count, meal plan, and extra beds.",
    inputSchema: {
      type: "object",
      properties: {
        roomId: {
          type: "string",
          enum: ["deluxe", "executive", "suite", "deluxe-room", "executive-room", "suite-room"],
          description: "Room category ID or slug",
        },
        nights: { type: "integer", minimum: 1, description: "Number of nights" },
        adults: { type: "integer", minimum: 1, default: 2, description: "Number of adult guests" },
        mealPlan: {
          type: "string",
          enum: ["EP", "CP", "MAP", "AP"],
          default: "EP",
          description: "Meal plan add-on",
        },
        extraBeds: { type: "integer", minimum: 0, default: 0, description: "Number of extra beds" },
      },
      required: ["roomId", "nights"],
    },
  },
];

const SERVER_INFO = {
  name: "divine-view-hotel-mcp",
  version: "1.0.0",
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version",
};

function findMcpRoom(roomId: unknown): McpRoom | undefined {
  const key = String(roomId || "").trim().toLowerCase();
  if (key === "premium") {
    return ROOMS.find((r) => r.id === "suite");
  }
  return ROOMS.find((r) => r.id === key || r.slug === key);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      status: "online",
      protocol: "MCP Streamable HTTP (JSON-RPC 2.0)",
      server: SERVER_INFO,
      tools: TOOLS.map((t) => t.name),
      llmsTxt: "/llms.txt",
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, method, params } = body;

    // Notifications have no id and require 202 Accepted with empty body
    if (id === undefined && typeof method === "string" && method.startsWith("notifications/")) {
      return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
    }

    // Dual-era discovery: 2026-07-28 (server/discover) & 2025-11-25 (initialize)
    if (method === "initialize" || method === "server/discover") {
      const requestedVersion =
        params?.protocolVersion ||
        params?._meta?.["io.modelcontextprotocol/protocolVersion"] ||
        "2025-11-25";

      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: requestedVersion,
            capabilities: { tools: { listChanged: false } },
            serverInfo: SERVER_INFO,
          },
        },
        { headers: CORS_HEADERS }
      );
    }

    if (method === "tools/list") {
      return NextResponse.json(
        { jsonrpc: "2.0", id, result: { tools: TOOLS } },
        { headers: CORS_HEADERS }
      );
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const args = params?.arguments ?? {};

      if (toolName === "get_room_tariffs") {
        const payload = {
          hotel: HOTEL_INFO.name,
          address: HOTEL_INFO.address.full,
          checkInTime: HOTEL_INFO.checkInTime,
          checkOutTime: HOTEL_INFO.checkOutTime,
          rooms: ROOMS,
          mealAddons: MEAL_ADDONS,
          extraBedPerNightInr: EXTRA_BED_INR,
          childPolicy: "Children below 5 years get a complimentary meal plan and stay free when sharing existing bedding.",
          bookingContact: HOTEL_INFO.phoneRaw,
          bookingAltContact: HOTEL_INFO.altPhone,
          bookingEmail: HOTEL_INFO.email,
        };
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] },
          },
          { headers: CORS_HEADERS }
        );
      }

      if (toolName === "calculate_stay_quote") {
        const room = findMcpRoom(args.roomId);
        if (!room) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown roomId: ${args.roomId}` } },
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const nights = Math.max(1, Number(args.nights || 1));
        const adults = Math.max(1, Number(args.adults || 2));
        const extraBeds = Math.max(0, Number(args.extraBeds || 0));
        const planKey = String(args.mealPlan || "EP").toUpperCase();
        const plan = MEAL_ADDONS[planKey] ?? MEAL_ADDONS.EP;

        const roomCost = room.baseRateInr * nights;
        const mealCost = plan.perPersonInr * adults * nights;
        const extraBedCost = EXTRA_BED_INR * extraBeds * nights;
        const subtotal = roomCost + mealCost + extraBedCost;
        const estimatedGst5Percent = Math.round(subtotal * (HOTEL_INFO.gstRate || 0.05));

        const quote = {
          room: room.name,
          nights,
          adults,
          mealPlan: `${planKey} (${plan.label})`,
          extraBeds,
          breakdownInr: {
            roomCost,
            mealCost,
            extraBedCost,
            subtotalBeforeGst: subtotal,
            estimatedGst: estimatedGst5Percent,
            estimatedTotalWithGst: subtotal + estimatedGst5Percent,
          },
          note: `GST extra as applicable (5% for room tariffs up to ₹7,500/night). Contact ${HOTEL_INFO.phoneRaw} to confirm.`,
        };

        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: { content: [{ type: "text", text: JSON.stringify(quote, null, 2) }] },
          },
          { headers: CORS_HEADERS }
        );
      }

      return NextResponse.json(
        { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32601, message: `Unsupported method: ${method}` } },
      { status: 400, headers: CORS_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON-RPC payload" } },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}
