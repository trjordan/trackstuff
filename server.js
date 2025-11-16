import express from 'express';
import multer from 'multer';
import initSqlJs from 'sql.js';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const upload = multer({ dest: 'uploads/' });

// Track configurations
const TRACKS = {
  VIR: {
    name: 'Virginia International Raceway',
    startFinish: {
      lat: 36.56879184694768,
      lon: -79.20686049685142
    },
    radius: 25 // meters
  }
};

// Initialize SQL.js
const SQL = await initSqlJs();
let db;

const dbPath = 'trackdata.db';
if (existsSync(dbPath)) {
  const buffer = readFileSync(dbPath);
  db = new SQL.Database(buffer);
} else {
  db = new SQL.Database();
}

// Save database to disk
function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  writeFileSync(dbPath, buffer);
}

// Create table
db.run(`
  CREATE TABLE IF NOT EXISTS track_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT,
    timestamp TEXT,
    lap_no INTEGER,
    sector_no INTEGER,
    vehicle_speed REAL,
    lateral_acceleration REAL,
    longitudinal_acceleration REAL,
    outside_temperature REAL,
    steering_angle REAL,
    engine_rpm INTEGER,
    engine_temperature REAL,
    gear INTEGER,
    height REAL,
    longitude REAL,
    latitude REAL,
    heading REAL,
    oil_temperature REAL,
    boost_pressure REAL,
    accelerator_pedal_position REAL,
    yaw_rate REAL,
    gps_deviation REAL,
    tire_speed_fl REAL,
    tire_speed_fr REAL,
    tire_speed_rl REAL,
    tire_speed_rr REAL,
    tire_pressure_fl REAL,
    tire_pressure_fr REAL,
    tire_pressure_rl REAL,
    tire_pressure_rr REAL,
    tire_temperature_fl REAL,
    tire_temperature_fr REAL,
    tire_temperature_rl REAL,
    tire_temperature_rr REAL,
    torque REAL
  )
`);

app.use(express.static('public'));
app.use(express.json());

// Parse CSV data with European format (semicolon delimiter, comma decimal)
function parseTrackCSV(content) {
  const lines = content.split('\n').filter(line => line.trim());

  // First line is metadata, second line is headers, rest is data
  const headerLine = lines[1];
  const dataLines = lines.slice(2);

  const records = [];
  const sessionId = lines[0].split(';')[1] || 'unknown';

  for (const line of dataLines) {
    if (!line.startsWith('dataset;')) continue;

    const fields = line.split(';');

    // Helper to parse European decimal format (comma to dot)
    const parseNum = (val) => {
      if (!val || val === '') return null;
      return parseFloat(val.replace(',', '.'));
    };

    // Helper to parse degree/minute/second format to decimal
    const parseDMS = (dms) => {
      if (!dms || dms === '') return null;
      // Format: 79°10'51.3"W or 36°13'03.9"N
      // Match any character as degree symbol (°, �, etc.)
      const match = dms.match(/(\d+).(\d+)'([\d.]+)"([NSEW])/);
      if (!match) return null;

      const [, degrees, minutes, seconds, direction] = match;
      let decimal = parseFloat(degrees) + parseFloat(minutes)/60 + parseFloat(seconds)/3600;

      // Make negative if West or South
      if (direction === 'W' || direction === 'S') {
        decimal = -decimal;
      }

      return decimal;
    };

    records.push({
      session_id: sessionId,
      timestamp: fields[1],
      lap_no: parseInt(fields[2]) || null,
      sector_no: parseInt(fields[3]) || null,
      vehicle_speed: parseNum(fields[13]),
      lateral_acceleration: parseNum(fields[14]),
      longitudinal_acceleration: parseNum(fields[15]),
      outside_temperature: parseNum(fields[16]),
      steering_angle: parseNum(fields[17]),
      engine_rpm: parseInt(fields[18]) || null,
      engine_temperature: parseNum(fields[19]),
      gear: parseInt(fields[20]) || null,
      height: parseNum(fields[21]),
      longitude: parseDMS(fields[24]), // Use formatted column instead of raw
      latitude: parseDMS(fields[25]),  // Use formatted column instead of raw
      heading: parseNum(fields[31]),
      oil_temperature: parseNum(fields[32]),
      boost_pressure: parseNum(fields[33]),
      accelerator_pedal_position: parseNum(fields[35]),
      yaw_rate: parseNum(fields[37]),
      gps_deviation: parseNum(fields[38]),
      tire_speed_fl: parseNum(fields[48]),
      tire_speed_fr: parseNum(fields[49]),
      tire_speed_rl: parseNum(fields[50]),
      tire_speed_rr: parseNum(fields[51]),
      tire_pressure_fl: parseNum(fields[56]),
      tire_pressure_fr: parseNum(fields[57]),
      tire_pressure_rl: parseNum(fields[58]),
      tire_pressure_rr: parseNum(fields[59]),
      tire_temperature_fl: parseNum(fields[60]),
      tire_temperature_fr: parseNum(fields[61]),
      tire_temperature_rl: parseNum(fields[62]),
      tire_temperature_rr: parseNum(fields[63]),
      torque: parseNum(fields[52])
    });
  }

  return records;
}

// Upload endpoint
app.post('/upload', upload.single('file'), (req, res) => {
  try {
    const content = readFileSync(req.file.path, 'utf-8');
    const records = parseTrackCSV(content);

    for (const record of records) {
      db.run(
        `INSERT INTO track_data (
          session_id, timestamp, lap_no, sector_no, vehicle_speed,
          lateral_acceleration, longitudinal_acceleration, outside_temperature,
          steering_angle, engine_rpm, engine_temperature, gear, height,
          longitude, latitude, heading, oil_temperature, boost_pressure,
          accelerator_pedal_position, yaw_rate, gps_deviation,
          tire_speed_fl, tire_speed_fr, tire_speed_rl, tire_speed_rr,
          tire_pressure_fl, tire_pressure_fr, tire_pressure_rl, tire_pressure_rr,
          tire_temperature_fl, tire_temperature_fr, tire_temperature_rl, tire_temperature_rr,
          torque
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.session_id, record.timestamp, record.lap_no, record.sector_no,
          record.vehicle_speed, record.lateral_acceleration, record.longitudinal_acceleration,
          record.outside_temperature, record.steering_angle, record.engine_rpm,
          record.engine_temperature, record.gear, record.height, record.longitude,
          record.latitude, record.heading, record.oil_temperature, record.boost_pressure,
          record.accelerator_pedal_position, record.yaw_rate, record.gps_deviation,
          record.tire_speed_fl, record.tire_speed_fr, record.tire_speed_rl, record.tire_speed_rr,
          record.tire_pressure_fl, record.tire_pressure_fr, record.tire_pressure_rl, record.tire_pressure_rr,
          record.tire_temperature_fl, record.tire_temperature_fr, record.tire_temperature_rl, record.tire_temperature_rr,
          record.torque
        ]
      );
    }

    saveDatabase();
    res.json({ success: true, count: records.length });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// Get all data
app.get('/data', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 1000;
    const offset = parseInt(req.query.offset) || 0;

    const result = db.exec('SELECT * FROM track_data ORDER BY id LIMIT ? OFFSET ?', [limit, offset]);
    const countResult = db.exec('SELECT COUNT(*) as count FROM track_data');

    let data = [];
    if (result.length > 0) {
      const columns = result[0].columns;
      const values = result[0].values;
      data = values.map(row => {
        const obj = {};
        columns.forEach((col, i) => {
          obj[col] = row[i];
        });
        return obj;
      });
    }

    const total = countResult.length > 0 ? countResult[0].values[0][0] : 0;

    res.json({ data, total });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get sessions with nice names
app.get('/sessions', (req, res) => {
  try {
    // Get session_id and the earliest timestamp for each session
    const result = db.exec(`
      SELECT session_id, MIN(timestamp) as first_timestamp
      FROM track_data
      GROUP BY session_id
      ORDER BY first_timestamp
    `);

    if (result.length === 0 || result[0].values.length === 0) {
      return res.json([]);
    }

    // Parse and group by date
    const sessionsByDate = {};
    const sessionData = result[0].values.map(row => ({
      session_id: row[0],
      timestamp: new Date(row[1])
    }));

    sessionData.forEach(session => {
      const dateKey = session.timestamp.toDateString(); // "Sat Nov 15 2025"
      if (!sessionsByDate[dateKey]) {
        sessionsByDate[dateKey] = [];
      }
      sessionsByDate[dateKey].push(session);
    });

    // Generate nice names
    const sessions = [];
    Object.keys(sessionsByDate).forEach(dateKey => {
      const dateSessions = sessionsByDate[dateKey];
      dateSessions.forEach((session, index) => {
        const sessionNum = index + 1;

        sessions.push({
          session_id: session.session_id,
          timestamp: session.timestamp.toISOString(),
          sessionNum: dateSessions.length > 1 ? sessionNum : null
        });
      });
    });

    res.json(sessions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get laps for a session with lap times
app.get('/laps/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    const result = db.exec(`
      SELECT
        lap_no,
        MIN(timestamp) as start_time,
        MAX(timestamp) as end_time,
        MAX(vehicle_speed) as max_speed,
        COUNT(*) as point_count
      FROM track_data
      WHERE session_id = ?
      GROUP BY lap_no
      ORDER BY lap_no
    `, [sessionId]);

    let laps = [];
    if (result.length > 0) {
      const columns = result[0].columns;
      const values = result[0].values;

      laps = values.map(row => {
        const lapNo = row[0];
        const startTime = new Date(row[1]);
        const endTime = new Date(row[2]);
        const maxSpeed = row[3];
        const pointCount = row[4];

        const lapTimeMs = endTime - startTime;
        const lapTimeSec = lapTimeMs / 1000;

        return {
          lap_no: lapNo,
          lap_time: lapTimeSec,
          lap_time_formatted: formatLapTime(lapTimeSec),
          max_speed: maxSpeed,
          point_count: pointCount
        };
      });
    }
    res.json(laps);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function to format lap time
function formatLapTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(3);
  return mins > 0 ? `${mins}:${secs.padStart(6, '0')}` : `${secs}s`;
}

// Get data for a specific lap
app.get('/lap/:sessionId/:lapNo', (req, res) => {
  try {
    const { sessionId, lapNo } = req.params;
    const result = db.exec(
      'SELECT * FROM track_data WHERE session_id = ? AND lap_no = ? ORDER BY id',
      [sessionId, parseInt(lapNo)]
    );

    let data = [];
    if (result.length > 0) {
      const columns = result[0].columns;
      const values = result[0].values;
      data = values.map(row => {
        const obj = {};
        columns.forEach((col, i) => {
          obj[col] = row[i];
        });
        return obj;
      });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reprocess laps for a session using GPS-based detection
app.post('/reprocess-laps/:sessionId', express.json(), (req, res) => {
  try {
    const { sessionId } = req.params;
    const { customStartFinish } = req.body || {};

    // Get all data for this session
    const result = db.exec(
      'SELECT id, latitude, longitude, timestamp FROM track_data WHERE session_id = ? ORDER BY id',
      [sessionId]
    );

    if (result.length === 0 || result[0].values.length === 0) {
      return res.json({ success: false, message: 'No data found' });
    }

    const rows = result[0].values.map(row => ({
      id: row[0],
      latitude: row[1],
      longitude: row[2],
      timestamp: row[3]
    }));

    // Calculate distance between two GPS points (Haversine formula)
    function getDistance(lat1, lon1, lat2, lon2) {
      const R = 6371e3; // Earth radius in meters
      const φ1 = lat1 * Math.PI / 180;
      const φ2 = lat2 * Math.PI / 180;
      const Δφ = (lat2 - lat1) * Math.PI / 180;
      const Δλ = (lon2 - lon1) * Math.PI / 180;

      const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ/2) * Math.sin(Δλ/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

      return R * c; // Distance in meters
    }

    // Auto-detect track by finding closest known track to session GPS points
    let detectedTrack = null;
    let minAvgDistance = Infinity;

    for (const [trackKey, track] of Object.entries(TRACKS)) {
      // Calculate average distance from start/finish to all GPS points
      let totalDistance = 0;
      let count = 0;

      for (const row of rows.slice(0, Math.min(1000, rows.length))) {
        if (row.latitude && row.longitude) {
          const dist = getDistance(
            track.startFinish.lat,
            track.startFinish.lon,
            row.latitude,
            row.longitude
          );
          totalDistance += dist;
          count++;
        }
      }

      const avgDistance = totalDistance / count;
      if (avgDistance < minAvgDistance) {
        minAvgDistance = avgDistance;
        detectedTrack = track;
      }
    }

    // Use custom start/finish if provided, otherwise detect track or use first GPS point
    let startLat, startLon, finishLineRadius, trackName;
    if (customStartFinish && customStartFinish.lat && customStartFinish.lon) {
      startLat = customStartFinish.lat;
      startLon = customStartFinish.lon;
      finishLineRadius = 50; // Increased to 50 meters for GPS drift
      trackName = 'Custom';
      console.log(`Using custom start/finish: ${startLat}, ${startLon}`);
    } else if (detectedTrack && minAvgDistance < 5000) { // Within 5km average
      startLat = detectedTrack.startFinish.lat;
      startLon = detectedTrack.startFinish.lon;
      finishLineRadius = detectedTrack.radius;
      trackName = detectedTrack.name;
      console.log(`Detected track: ${detectedTrack.name}`);
    } else {
      startLat = rows[0].latitude;
      startLon = rows[0].longitude;
      finishLineRadius = 20;
      trackName = 'Unknown';
      console.log('Using first GPS point as start/finish');
    }

    const minLapDuration = 60; // seconds

    let currentLap = 1;
    let lapStartTime = new Date(rows[0].timestamp);
    let lapStartIndex = 0;
    const updates = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      if (!row.latitude || !row.longitude) continue;

      const distance = getDistance(startLat, startLon, row.latitude, row.longitude);
      const currentTime = new Date(row.timestamp);
      const timeSinceLapStart = (currentTime - lapStartTime) / 1000; // seconds

      // Check if we've crossed the finish line
      if (i > lapStartIndex + 50 && // At least 50 samples into the lap (~5 seconds at 9Hz)
          distance < finishLineRadius &&
          timeSinceLapStart >= minLapDuration) {

        console.log(`Lap ${currentLap} detected: ${timeSinceLapStart.toFixed(1)}s, ${i - lapStartIndex} points`);

        // Start new lap
        currentLap++;
        lapStartTime = currentTime;
        lapStartIndex = i;
      }

      updates.push({ id: row.id, lap: currentLap });
    }

    // Update database
    for (const update of updates) {
      db.run('UPDATE track_data SET lap_no = ? WHERE id = ?', [update.lap, update.id]);
    }

    saveDatabase();

    res.json({
      success: true,
      totalPoints: rows.length,
      lapsDetected: currentLap,
      track: trackName,
      message: trackName !== 'Unknown'
        ? `Detected ${currentLap} laps at ${trackName} from ${rows.length} data points`
        : `Detected ${currentLap} laps from ${rows.length} data points`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// Delete a session
app.delete('/session/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;

    // Get count before deletion
    const countResult = db.exec('SELECT COUNT(*) as count FROM track_data WHERE session_id = ?', [sessionId]);
    const count = countResult.length > 0 ? countResult[0].values[0][0] : 0;

    if (count === 0) {
      return res.json({ success: false, message: 'Session not found' });
    }

    // Delete all data for this session
    db.run('DELETE FROM track_data WHERE session_id = ?', [sessionId]);
    saveDatabase();

    res.json({
      success: true,
      message: `Deleted session ${sessionId} (${count} data points)`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
