interface Station {
  id: string;
  latitude: number;
  longitude: number;
}

interface RequestBody {
  latitude: number;
  longitude: number;
  stations: Station[];
}

interface StationWithDistance extends Station {
  distance: number;
}

interface GoogleDirectionsResponse {
  routes: {
    duration: string;
    distanceMeters: number;
  }[];
}

interface Response {
  stationId: string;
  travelTimeSeconds: number;
  distanceMiles: number;
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function getGoogleDirections(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<{ durationSeconds: number; distanceMiles: number } | null> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    throw new Error('GOOGLE_MAPS_API_KEY environment variable is required');
  }

  const requestBody = {
    origin: {
      location: {
        latLng: {
          latitude: originLat,
          longitude: originLng
        }
      }
    },
    destination: {
      location: {
        latLng: {
          latitude: destLat,
          longitude: destLng
        }
      }
    },
    travelMode: "DRIVE",
    routingPreference: "TRAFFIC_AWARE"
  };

  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      console.error(`Google API error: ${response.status} ${response.statusText}`);
      return null;
    }

    const data = await response.json() as GoogleDirectionsResponse;

    if (!data.routes || data.routes.length === 0) {
      return null;
    }

    const route = data.routes[0];
    if (!route) {
      return null;
    }

    const durationSeconds = parseInt(route.duration.replace('s', ''));
    const distanceMiles = route.distanceMeters * 0.000621371; // Convert meters to miles

    return { durationSeconds, distanceMiles };
  } catch (error) {
    console.error('Error calling Google Directions API:', error);
    return null;
  }
}

async function findNearestStation(requestBody: RequestBody): Promise<Response | null> {
  const { latitude, longitude, stations } = requestBody;

  // Calculate straight-line distances and sort
  const stationsWithDistance: StationWithDistance[] = stations.map(station => ({
    ...station,
    distance: haversineDistance(latitude, longitude, station.latitude, station.longitude)
  }));

  // Get the 3 closest stations by straight-line distance
  const closestThree = stationsWithDistance
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3);

  let bestStation: Response | null = null;

  // Check driving time for each of the 3 closest stations
  for (const station of closestThree) {
    const directions = await getGoogleDirections(
      latitude,
      longitude,
      station.latitude,
      station.longitude
    );

    if (directions) {
      if (!bestStation || directions.durationSeconds < bestStation.travelTimeSeconds) {
        bestStation = {
          stationId: station.id,
          travelTimeSeconds: directions.durationSeconds,
          distanceMiles: directions.distanceMiles
        };
      }
    }
  }

  return bestStation;
}

const server = Bun.serve({
  port: process.env.PORT || 3000,
  async fetch(req) {
    // Handle CORS
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    if (req.method !== 'POST') {
      return new Response('Method not allowed', {
        status: 405,
        headers: {
          'Access-Control-Allow-Origin': '*',
        }
      });
    }

    try {
      const body = await req.json() as RequestBody;

      // Validate request body
      if (!body.latitude || !body.longitude || !Array.isArray(body.stations)) {
        return new Response('Invalid request body', {
          status: 400,
          headers: {
            'Access-Control-Allow-Origin': '*',
          }
        });
      }

      const result = await findNearestStation(body);

      if (!result) {
        return new Response('No route found to any station', {
          status: 404,
          headers: {
            'Access-Control-Allow-Origin': '*',
          }
        });
      }

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    } catch (error) {
      console.error('Server error:', error);
      return new Response('Internal server error', {
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
        }
      });
    }
  },
});

console.log(`🔥 Station Finder server running on port ${server.port}`);