
export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type NearbyActivity = {
  id: string;
  title: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string | null;
  capacity: number;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  hostName: string;
  joinRequestCount: number;
  acceptedCount?: number;

  // Optional fields if returned by the nearby-activities API.
  venueName?: string | null;
  availableSpots?: number;
};
