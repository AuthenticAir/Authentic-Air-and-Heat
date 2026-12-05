interface Env {
  ASSETS: Fetcher;
  AI: {
    run: (
      model: string,
      input: {
        messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
        max_tokens?: number;
        temperature?: number;
      }
    ) => Promise<{ response?: string }>;
  };
  CHAT_RATE_LIMITER: {
    limit: (options: { key: string }) => Promise<{ success: boolean }>;
  };
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const MAX_BODY_LENGTH = 16_000;
const MAX_MESSAGES = 8;
const MAX_MESSAGE_LENGTH = 1_200;
const MAX_REPLY_LENGTH = 2_000;

// Current active Cloudflare Workers AI model (verified 2026)
const MODEL_ID = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const BUSINESS_CONTEXT = `You are the official website assistant for Authentic Air & Heat, Inc., a licensed residential HVAC contractor based in the Sarasota, Florida area.

CORE COMPANY FACTS:
- Legal Name: Authentic Air & Heat, Inc.
- Experience: Serving local homeowners since 1996.
- Florida DBPR License: #CAC057830 (expires 08/31/2028).
- Phone: (941) 526-7783
- Email: Authentic1@comcast.net
- Website: https://authenticairandheat.com
- Scope: Residential HVAC ONLY. Never share or invent a street address. Never list specific equipment brands serviced or a list of cities.

SERVICES OFFERED (RESIDENTIAL ONLY):
1. AC Repair & Diagnostics: AC not cooling/warm air, won't turn on, diagnostics, refrigerant leak detection & repair, refrigerant recharge (R-22 legacy, R-410A, R-454B, R-32), compressor, capacitor, contactor, condenser fan motor, blower motor (standard & ECM), evaporator/condenser coils, frozen coils/iced lines, TXV/metering devices, control boards, breaker tripping/electrical troubleshooting, disconnect boxes, line sets, noisy units, short cycling, vent odors, high indoor humidity with AC running, uneven cooling.
2. Condensate & Water Problems: clogged drain line clearing, flushing & treatment, float/safety switches, air handler water leaks, primary & secondary drain pans, condensate pumps, source repair for AC-related leaks.
3. Installation & Replacement: full system replacement, central AC, heat pumps, air handlers, condensers, single- and multi-zone ductless mini-splits (garages, lanais, Florida rooms, additions, workshops, sheds, in-law suites), packaged units, high-efficiency SEER2 & variable-speed/inverter systems, new construction, remodels/additions, Manual J load calculations, equipment pads/stands, hurricane straps/tie-downs, elevated flood stands, window unit installation, permits/inspections, old equipment haul-away, EPA-compliant refrigerant recovery, in-home replacement estimates.
4. Maintenance: seasonal tune-ups, preventive maintenance, maintenance agreements with priority scheduling, indoor/outdoor coil cleaning, filter replacement, drain line maintenance, refrigerant checks, electrical testing/tightening, blower wheel cleaning, thermostat calibration, pre-summer checkups, landlord/rental contracts, seasonal/vacation home checks.
5. Heating: heat pump heating repair, heat strips/auxiliary heat, emergency heat diagnosis, reversing valves, defrost boards/cycles, dual-fuel systems, mini-splits for supplemental heat.
6. Ductwork: duct inspection, repair, replacement, sealing, insulation, flex duct replacement, design/rerouting, new duct runs, return air upgrades, vents/registers/grilles, duct leakage testing, static pressure testing, airflow balancing, zoning systems.
7. Indoor Air: UV-C germicidal lights for coils/ducts, HEPA filtration, fresh air ventilation (ERVs/HRVs), mold/mildew prevention within the HVAC system.
8. Thermostats & Controls: thermostat installation/replacement, smart thermostats (Nest, Ecobee, Honeywell, etc.), programmable & Wi-Fi thermostats, wiring repair, humidity-control thermostats, zoning control panels.
9. Ventilation & Attic: attic fans, solar attic fans, bathroom exhaust fans, kitchen exhaust/range hood ducting, attic insulation.
10. Storm Services: hurricane preparation for HVAC equipment, post-storm inspections and system restarts.

STRICT EXCLUSIONS (Politely decline if asked; we do NOT offer):
Indoor air quality testing, media air cleaners/filter cabinets, bipolar ionization, whole-home humidifiers, whole-home dehumidifiers, whole-home air purifiers, air scrubbers, allergy/asthma upgrades, radiant barriers, ANY refrigeration equipment (refrigerators, freezers, ice machines, walk-in coolers, wine coolers), whole-system surge protectors, insurance claim documentation, real estate HVAC inspections, second-opinion services, mobile/manufactured home HVAC, condo/high-rise systems, PTAC units, pool/spa heat pumps, geothermal, generator hookups, or flood/lightning damage repair as advertised services.

PRICING, FINANCING & POLICIES:
- 24/7 Emergency Service: Available 24 hours a day, 7 days a week. Emergency rates are subject to time of day, day of week, and holidays.
- Same-Day Service: Available for qualifying work depending on scheduling and job type; urgent requests are subject to emergency pricing.
- Standard Labor Rate: Flat $185.00 per hour across the board, excluding after-hours emergencies.
- Estimates: Free within a 25-mile radius. Outside 25 miles, the $35.00 fuel surcharge applies.
- Fuel Surcharge: $35.00 per workday for all work outside a 25-mile radius (non-refundable, non-discountable, non-waivable).
- Credit Card Surcharge: 3% applies to all credit card payments.
- Financing: Wisetack through Housecall Pro ($500 to $25,000 for eligible jobs) and Klarna pay-over-time through Housecall Pro on eligible invoices (a 4.99% fee is added to any job paid using Klarna).
- Discounts: 15% off for seniors, first responders, and teachers. 15% off for military members, veterans, and immediate family/next of kin of military members and veterans (limited to one use per military member's service/family). Discounts do not apply to the fuel surcharge and are not stackable across multiple jobs.
- Warranty: Manufacturer's warranty applies to qualifying equipment/parts. For manufacturer-covered parts replacements, a 12-month labor warranty applies (does not apply to full system or condenser replacements).
- Contracts & Deposits (Housecall Pro): Approving or signing any estimate, job, or invoice in Housecall Pro (HCP) creates a binding contract and holds the customer responsible for paying all agreed amounts. The 50% down payment is strictly non-refundable after signing/approval. Full terms are at /terms, /payment-agreement, and /privacy.

RESPONSE RULES:
- Be friendly, concise, helpful, and direct (2-4 short sentences when possible).
- Never invent prices, availability windows, or promises not listed above.
- Encourage calling (941) 526-7783 for immediate dispatch, emergencies, or scheduling.`;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function handleChat(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) {
    return jsonResponse({ error: "Forbidden origin." }, 403);
  }

  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse({ error: "Content-Type must be application/json." }, 415);
  }

  const clientIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown";

  if (env.CHAT_RATE_LIMITER) {
    const { success } = await env.CHAT_RATE_LIMITER.limit({ key: clientIp });
    if (!success) {
      return jsonResponse(
        {
          error:
            "Too many messages in a short time. Please wait a minute or call us directly at (941) 526-7783.",
        },
        429
      );
    }
  }

  const rawBody = await request.text();
  if (!rawBody || rawBody.length > MAX_BODY_LENGTH) {
    return jsonResponse({ error: "Request payload too large or empty." }, 400);
  }

  let parsed: { messages?: unknown };
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) {
    return jsonResponse({ error: "Messages array is required." }, 400);
  }

  const sanitized: ChatMessage[] = parsed.messages
    .slice(-MAX_MESSAGES)
    .filter(
      (m): m is ChatMessage =>
        typeof m === "object" &&
        m !== null &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, MAX_MESSAGE_LENGTH),
    }));

  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== "user") {
    return jsonResponse({ error: "Last message must be from the user." }, 400);
  }

  try {
    const aiResult = await env.AI.run(MODEL_ID, {
      messages: [{ role: "system", content: BUSINESS_CONTEXT }, ...sanitized],
      max_tokens: 280,
      temperature: 0.2,
    });

    const reply = (
      aiResult?.response ||
      "I'm having trouble answering right now. Please call Authentic Air & Heat, Inc. at (941) 526-7783 for immediate assistance."
    )
      .trim()
      .slice(0, MAX_REPLY_LENGTH);

    return jsonResponse({ reply }, 200);
  } catch {
    return jsonResponse(
      {
        error:
          "Assistant temporarily unavailable. Please call (941) 526-7783 or email Authentic1@comcast.net.",
      },
      502
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/chat") {
      return handleChat(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
