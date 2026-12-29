export interface HotelInfo {
  name: string;
  displayName: string;
  brandByline: string;
  tagline: string;
  starRating: number;
  category: string;
  phone: string;
  phoneRaw: string;
  altPhone: string;
  email: string;
  socials: {
    instagram: string;
    facebook: string;
  };
  address: {
    street: string;
    area: string;
    city: string;
    state: string;
    pincode: string;
    full: string;
    landmark: string;
  };
  checkInTime: string;
  checkOutTime: string;
  breakfastRatePerPerson: number;
  gstRate: number;
  earlyCheckInOffer?: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  amenities: string[];
  transportDistances: {
    name: string;
    distance: string;
    time: string;
    type: "rail" | "air" | "bus" | "landmark";
  }[];
}

export const PAY_AT_HOTEL_REQUEST_NOTICE = "Our front desk will contact you to review your request. Your booking is confirmed only after the hotel approves it.";

const displayName = "Hotel Ambarish Grand Residency";
const brandByline = "by Divine View";

export const HOTEL_INFO: HotelInfo = {
  name: `${displayName} ${brandByline}`,
  displayName,
  brandByline,
  tagline: "A comfortable Guwahati stay, made simple.",
  starRating: 3,
  category: "3-Star Business & Transit Hotel",
  phone: "088220 41211",
  phoneRaw: "+918822041211",
  altPhone: "+91 98643 41211",
  email: "reservations@ambarishbydivineview.com",
  socials: {
    instagram: "https://www.instagram.com/ambarishgrandresidency/",
    facebook: "https://www.facebook.com/profile.php?id=61593323074024",
  },
  address: {
    street: "Md Shah Road, Paltan Bazaar",
    area: "Paltan Bazaar",
    city: "Guwahati",
    state: "Assam",
    pincode: "781008",
    full: "Md Shah Road, Paltan Bazaar, Guwahati, Assam 781008",
    landmark: "200 meters from Guwahati Railway Station",
  },
  checkInTime: "12:00 PM",
  checkOutTime: "12:00 PM",
  breakfastRatePerPerson: 150,
  gstRate: 0.05,
  earlyCheckInOffer: "Complimentary Early Check-in from 5:00 AM onwards with no extra charge (subject to room availability)",
  coordinates: {
    lat: 26.1824,
    lng: 91.7516,
  },
  amenities: [
    "High-Speed Wi-Fi",
    "24/7 Front Desk & Security",
    "In-House Multi-Cuisine Restaurant",
    "Conference & Banquet Facilities",
    "Secure On-Site Car Parking",
    "24-Hour Power Backup",
    "Daily Housekeeping & Room Service",
    "Airport Pick Up & Dropping Service (Upon Request)",
    "Travel & Cab Assistance",
    "Elevator / Lift Access",
    "Doctor on Call",
  ],
  transportDistances: [
    {
      name: "Guwahati Railway Station (Paltan Bazaar Side)",
      distance: "250 meters",
      time: "3 mins walk",
      type: "rail",
    },
    {
      name: "Paltan Bazaar ASTC Bus Terminus",
      distance: "400 meters",
      time: "5 mins walk",
      type: "bus",
    },
    {
      name: "ISBT (Inter-State Bus Terminus) Betkuchi",
      distance: "8.5 km",
      time: "20 mins drive",
      type: "bus",
    },
    {
      name: "Lokpriya Gopinath Bordoloi Airport (GAU)",
      distance: "21.5 km",
      time: "40 mins drive",
      type: "air",
    },
    {
      name: "Maa Kamakhya Temple (Nilachal Hill)",
      distance: "7.2 km",
      time: "20 mins drive",
      type: "landmark",
    },
    {
      name: "Brahmaputra Riverfront / Fancy Bazaar",
      distance: "2.1 km",
      time: "8 mins drive",
      type: "landmark",
    },
  ],
};
