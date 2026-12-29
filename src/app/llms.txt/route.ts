import { HOTEL_INFO } from "@/data/hotel-info";

export const dynamic = "force-static";

export function GET() {
  return new Response(`# ${HOTEL_INFO.name}

> Modern 3-star business and transit hotel in Paltan Bazaar, Guwahati, Assam operated by Divine View Group. Offers double-occupancy rooms and suites, in-house dining, and corporate/social banquet facilities 250m from Guwahati Railway Station.

## Quick Facts
- Location: ${HOTEL_INFO.address.full}, India
- Check-in / Check-out: ${HOTEL_INFO.checkInTime} / ${HOTEL_INFO.checkOutTime} (complimentary early check-in from 5:00 AM subject to availability)
- Booking Phone & WhatsApp: ${HOTEL_INFO.phone} | ${HOTEL_INFO.altPhone}
- Email: ${HOTEL_INFO.email}
- Website: https://www.ambarishbydivineview.com
- Live AI Agent Endpoint (MCP): https://www.ambarishbydivineview.com/api/mcp

## Room Categories & Base Tariff (Double Occupancy, EP - Room Only)
- Double Deluxe Room (King/Queen or Twin): ₹2,300 / night (Double Occupancy)
- Executive King Room (King/Queen or Twin): ₹2,600 / night (Double Occupancy)
- Presidential Luxury Suite (Bedroom & Living Area): ₹4,000 / night (Double Occupancy)

## Meal Plan Add-ons & Extra Guest Policy
- CP (Breakfast): +₹150 per person / night
- MAP (Breakfast + 1 Meal): +₹450 per person / night
- AP (All Meals): +₹750 per person / night
- Extra Guest with Bed: +₹500 per person / night
- Children Policy: Complimentary meal plan for children below 5 years old
- Taxes: 5% GST applicable on room tariffs up to ₹7,500 / night

## Facilities & Services
- In-house multi-cuisine restaurant (The Ambarish Restaurant) and Pavillion Bar
- Corporate conference and banquet hall bookings
- Regional Northeast India tours via Divine View Tours (https://divineviewtours.com)

## Key Pages
- [Rooms & Tariffs](https://www.ambarishbydivineview.com/rooms): Room specifications and current rates
- [Book Online](https://www.ambarishbydivineview.com/booking): Live availability and direct booking
- [Meetings & Events](https://www.ambarishbydivineview.com/meetings-events): Corporate meetings and banquet inquiries
- [Location & Contact](https://www.ambarishbydivineview.com/location): Direct booking phone, WhatsApp, and directions
`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
