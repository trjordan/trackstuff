# TrackStuff

A web application for visualizing and analyzing car track data from CSV telemetry files.

## Features

- **Drag & Drop Upload**: Easy CSV file upload with automatic parsing
- **SQLite Storage**: Persistent data storage with session management
- **Automatic Lap Detection**: GPS-based lap detection with custom start/finish line support
- **Interactive Visualizations**:
  - Speed over time graph
  - Steering angle visualization
  - Longitudinal acceleration (throttle/brake) with color-coded segments
  - GPS track map with speed-based coloring
- **Session Management**: Automatic session naming with timestamps and lap counting
- **Lap Comparison**: Consistent Y-axis scaling across laps for easy performance comparison
- **Interactive Scrubber**: Synchronized crosshair across all charts and map
- **Fastest Lap Highlighting**: Automatically identifies and highlights your fastest lap

## Screenshots

### Data Table View
Browse your raw telemetry data with pagination

### Lap Visualization
Interactive graphs showing speed, steering, and acceleration with a synchronized scrubber that works across all charts and highlights your position on the GPS map.

### GPS Track Map
Visual representation of your laps with speed-based color coding (green = slower, red = faster). Click any point to set a custom start/finish line for lap detection.

## Installation

1. Clone the repository:
```bash
git clone https://github.com/trjordan/trackstuff.git
cd trackstuff
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser to `http://localhost:3000`

## Usage

### Uploading Data

1. Navigate to the main page
2. Drag and drop your CSV file or click to select
3. The data will be automatically parsed and stored

### CSV Format

The application expects semicolon-delimited CSV files with the following columns:
- Timestamp
- Lap number
- Sector number
- Vehicle speed
- Lateral acceleration
- Longitudinal acceleration
- Outside temperature
- Steering angle
- Engine RPM
- Gear
- GPS coordinates (DMS format: degrees°minutes'seconds"N/S/E/W)
- Height, heading, GPS deviation

European number format (comma as decimal separator) is supported.

### Viewing Visualizations

1. Click "View Visualizations →" to see your data
2. Select a session from the dropdown
3. Click on any lap in the table to view its data
4. Hover over the graphs to see a synchronized crosshair across all charts and the map
5. Compare laps easily with consistent Y-axis scaling

### Custom Lap Detection

If automatic lap detection doesn't work correctly:

1. Click on the GPS map at the point you want to use as start/finish
2. A green dot will appear showing a 50-meter detection radius
3. Click "Reprocess with this point" to re-detect laps
4. The system will identify laps each time the car passes within 50 meters of this point

### Managing Sessions

- Sessions are automatically named by date, time, and sequence number
- Delete sessions using the "Delete" button
- Reprocess laps at any time with the "Reprocess Laps" button

## Technical Details

### Stack

- **Backend**: Node.js with Express
- **Database**: SQL.js (pure JavaScript SQLite)
- **Frontend**: Vanilla JavaScript with Chart.js
- **File Upload**: Multer
- **CSV Parsing**: csv-parse

### Architecture

- Single-page application with server-side rendering
- RESTful API endpoints for data access
- Client-side timezone conversion
- Canvas-based GPS map rendering
- Haversine formula for GPS distance calculations
- DMS (Degrees/Minutes/Seconds) to decimal coordinate conversion

## API Endpoints

- `POST /upload` - Upload CSV file
- `GET /sessions` - List all sessions
- `GET /laps/:sessionId` - Get laps for a session
- `GET /lap/:sessionId/:lapNo` - Get data for a specific lap
- `POST /reprocess-laps/:sessionId` - Reprocess lap detection
- `DELETE /session/:sessionId` - Delete a session
- `GET /data` - Get paginated raw data

## Development

The application uses ES6 modules. Make sure your `package.json` includes:
```json
{
  "type": "module"
}
```

## Known Issues

- GPS calibration offsets may require manual start/finish point selection
- Very large CSV files (>100MB) may take time to process

## License

MIT

## Contributing

Pull requests welcome! Please ensure your code follows the existing style and includes appropriate documentation.
