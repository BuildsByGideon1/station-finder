# Fire Station Finder API

A Bun server that finds the nearest fire station by actual driving time using the Google Directions API.

## Features

- Calculates straight-line distances using the Haversine formula
- Selects the 3 closest stations by distance
- Uses Google Directions API to get actual driving times
- Returns the station with the shortest driving time
- Built with Bun runtime for performance
- Ready for Railway deployment

## Setup

1. **Install dependencies:**
   ```bash
   bun install
   ```

2. **Set environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env and add your Google Maps API key
   ```

3. **Run the server:**
   ```bash
   bun run start
   # or for development with auto-restart:
   bun run dev
   ```

## API Usage

### Endpoint
`POST /`

### Request Format
```json
{
  "latitude": 33.4221248,
  "longitude": -111.6848773,
  "stations": [
    {"id": "001Hr00002BTW7VIAX", "latitude": 38.7945952, "longitude": -106.5348379},
    {"id": "001Hr00002BTcxMIAT", "latitude": 35.8834317, "longitude": -84.1614431}
  ]
}
```

### Response Format
```json
{
  "stationId": "001Hr00002BTW7VIAX",
  "travelTimeSeconds": 420,
  "distanceMiles": 5.2
}
```

### Error Responses
- `400 Bad Request`: Invalid request body
- `404 Not Found`: No route found to any station
- `405 Method Not Allowed`: Non-POST request
- `500 Internal Server Error`: Server error

## Deployment to Railway

1. **Connect your GitHub repository to Railway**
2. **Set environment variables in Railway:**
   - `GOOGLE_MAPS_API_KEY`: Your Google Maps API key
   - `PORT`: Will be set automatically by Railway

3. **Deploy:**
   Railway will automatically build and deploy using the `railway.toml` configuration.

## Google Maps API Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the "Routes API" (part of Google Maps Platform)
4. Create credentials (API Key)
5. Restrict the API key to the Routes API for security

## Algorithm

1. **Distance Calculation**: Uses the Haversine formula to calculate straight-line distances from the subject property to all stations
2. **Pre-filtering**: Selects the 3 closest stations by straight-line distance to minimize API calls
3. **Route Calculation**: Calls Google Directions API for actual driving time and distance
4. **Selection**: Returns the station with the shortest driving time

## Development

### File Structure
```
├── index.ts           # Main server file
├── package.json       # Dependencies and scripts
├── railway.toml       # Railway deployment config
├── .env.example       # Environment variables template
└── README.md          # This file
```

### Testing
```bash
# Start the server
bun run start

# Test with curl
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "latitude": 33.4221248,
    "longitude": -111.6848773,
    "stations": [
      {"id": "test1", "latitude": 33.423, "longitude": -111.685},
      {"id": "test2", "latitude": 33.456, "longitude": -111.712}
    ]
  }'
```
