# FlowState Stadium — System Architecture

> A high-performance, real-time platform built on Google Cloud & Firebase to eliminate physical friction at 50,000+ capacity sporting venues.

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
│  Progressive Web App (Dark-Mode, High-Contrast)                 │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐           │
│  │ Heatmap  │ │ Concessi │ │ GreenPath│ │   Chat   │           │
│  │ (Canvas) │ │ ons(TTF) │ │ (Routing)│ │ (Zones)  │           │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘           │
│       │             │            │             │                 │
│       └─────────────┼────────────┼─────────────┘                │
│                     │  Firebase SDK (WebSocket)                  │
└─────────────────────┼────────────────────────────────────────────┘
                      │
┌─────────────────────┼────────────────────────────────────────────┐
│                 FIREBASE LAYER                                   │
│  ┌──────────────────┴──────────────────┐                         │
│  │        Cloud Firestore (Realtime)   │                         │
│  │  ┌─────────┐ ┌──────┐ ┌──────────┐ │                         │
│  │  │ sensors │ │orders│ │ exitGates│ │                         │
│  │  │ /zones  │ │      │ │          │ │                         │
│  │  └─────────┘ └──────┘ └──────────┘ │                         │
│  │  ┌──────────┐ ┌─────────────────┐   │                         │
│  │  │chatRooms │ │ users/sessions  │   │                         │
│  │  └──────────┘ └─────────────────┘   │                         │
│  └─────────────────────────────────────┘                         │
│  ┌───────────────┐  ┌───────────────┐  ┌──────────────────┐     │
│  │Cloud Functions│  │   FCM (Push)  │  │  Firebase Auth   │     │
│  │ (Serverless)  │  │ Notifications │  │  (Anonymous/SSO) │     │
│  └───────┬───────┘  └───────────────┘  └──────────────────┘     │
└──────────┼───────────────────────────────────────────────────────┘
           │
┌──────────┼───────────────────────────────────────────────────────┐
│      GOOGLE CLOUD BACKBONE                                       │
│  ┌───────┴───────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Cloud Run    │  │ Pub/Sub      │  │ Cloud CDN / Global   │  │
│  │  (Inference)  │  │ (IoT Ingest) │  │ Load Balancer        │  │
│  └───────────────┘  └──────────────┘  └──────────────────────┘  │
│  ┌───────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ BigQuery      │  │ Memorystore  │  │ IoT Core             │  │
│  │ (Analytics)   │  │ (Redis Cache)│  │ (Sensor Gateway)     │  │
│  └───────────────┘  └──────────────┘  └──────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. Firestore Schema

### 2.1 `venues/{venueId}`
```json
{
  "name": "FlowState Arena",
  "capacity": 55000,
  "location": { "lat": 40.7484, "lng": -73.9857 },
  "sections": 48,
  "exitGates": 12,
  "concessionStands": 24
}
```

### 2.2 `venues/{venueId}/zones/{zoneId}` — IoT Sensor Data
```json
{
  "sectionRange": "101-105",
  "currentDensity": 0.82,       // 0.0 → 1.0 normalized
  "sensorCount": 6,
  "lastUpdated": "2026-04-20T17:00:00Z",
  "temperatureC": 28,
  "noiseDb": 92,
  "flowRatePerMin": 145          // people per minute throughput
}
```
> **Write frequency:** Every 2 seconds per zone (batched).
> **Reads:** `onSnapshot` listeners on the client — Firestore pushes diffs.

### 2.3 `venues/{venueId}/concessions/{standId}`
```json
{
  "name": "Grill House - Gate C",
  "location": { "section": 205, "level": 2 },
  "menu": [
    { "id": "burger-01", "name": "Classic Burger", "price": 12.50, "prepTimeSec": 180 },
    { "id": "fries-01",  "name": "Loaded Fries",  "price": 8.00,  "prepTimeSec": 120 }
  ],
  "currentQueueLength": 14,
  "avgServiceTimeSec": 45,
  "status": "open"
}
```

### 2.4 `venues/{venueId}/orders/{orderId}`
```json
{
  "userId": "anon_abc123",
  "standId": "stand-c3",
  "items": [{ "id": "burger-01", "qty": 2 }],
  "status": "preparing",          // placed → preparing → ready → picked_up
  "estimatedReadyAt": "2026-04-20T17:12:30Z",
  "walkTimeSec": 210,
  "ttfSec": 390,                  // Total Time-to-Food
  "createdAt": "2026-04-20T17:06:00Z"
}
```

### 2.5 `venues/{venueId}/exitGates/{gateId}`
```json
{
  "name": "Gate D - North Parking",
  "type": "parking",             // parking | transit | rideshare | pedestrian
  "currentCongestion": 0.35,     // 0.0 → 1.0
  "throughputPerMin": 220,
  "connectedTransit": ["Metro Line 4", "Bus 22A"],
  "estimatedClearTimeSec": 480,
  "coordinates": { "x": 0.75, "y": 0.12 }
}
```

### 2.6 `venues/{venueId}/chatRooms/{sectionId}`
```json
{
  "sectionRange": "201-205",
  "activeUsers": 347,
  "createdAt": "2026-04-20T15:00:00Z",
  "expiresAt": "2026-04-20T20:00:00Z"
}
```

### 2.7 `venues/{venueId}/chatRooms/{sectionId}/messages/{msgId}`
```json
{
  "userId": "anon_xyz789",
  "displayName": "Seat 203-R12",
  "text": "What a goal! 🔥",
  "timestamp": "2026-04-20T17:08:22Z",
  "reactions": { "🔥": 12, "👏": 5 }
}
```

---

## 3. High-Performance ("Antigravity") Principles

### 3.1 Edge Computing & CDN Strategy

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Static Assets** | Cloud CDN + Firebase Hosting | Sub-50ms load times globally. HTML/CSS/JS cached at 100+ edge PoPs. |
| **IoT Ingest** | Cloud IoT Core → Pub/Sub | Sensor data ingested at the nearest Google Cloud region. Pub/Sub provides buffering during spikes. |
| **Compute at Edge** | Cloud Run (multi-region) | TTF calculations and exit routing run as stateless containers auto-scaled per request. Cold-start < 100ms. |
| **In-Venue Edge** | Memorystore (Redis) | Hot data (current densities, queue lengths) cached in-memory. Read latency < 1ms. |

### 3.2 Low-Latency Data Sync

```
Sensor → Pub/Sub → Cloud Function (aggregate) → Firestore → Client (WebSocket)
         ↕                                         ↕
     < 50ms                                    < 100ms
                    End-to-end: < 200ms
```

**Key techniques:**
1. **Firestore `onSnapshot` listeners** — Clients receive only document diffs, not full payloads. For 50k users watching the heatmap, Firestore fan-out handles this natively.
2. **Batched writes** — IoT sensors write to Pub/Sub, a Cloud Function aggregates per-zone data every 2 seconds and writes a single Firestore document per zone (not per sensor).
3. **Client-side prediction** — The heatmap interpolates between server states using lerp animations. This masks network jitter and produces smooth visual transitions.

### 3.3 Scaling to 50,000+ Concurrent Users

| Challenge | Solution |
|-----------|----------|
| **Firestore hot-spot** | Shard zone documents across sub-collections. Use distributed counters for chat `activeUsers`. |
| **FCM burst at final whistle** | Cloud Functions trigger a Pub/Sub topic per exit zone. FCM sends are parallelized across Cloud Run instances (auto-scaled to 1000+ in < 5s). |
| **Chat message fan-out** | Paginate messages (last 50 visible). Clients use cursor-based `onSnapshot`. Old messages archived to BigQuery. |
| **Peak order volume** | Orders written to a Pub/Sub queue first (guaranteed delivery). Cloud Function processes sequentially per stand to prevent overselling. |
| **Client rendering** | Canvas-based heatmap with `requestAnimationFrame` loop — 60fps even on mid-range phones. No DOM manipulation for the map. |

### 3.4 Resilience

- **Firestore Offline Persistence** — If a user loses connectivity in a crowded venue, the app continues to function with cached data. Orders queue locally and sync when reconnected.
- **Cloud Run auto-healing** — Failed containers are replaced in < 2 seconds.
- **Multi-region Firestore** — `nam5` (US) or `eur3` (EU) configurations for automatic failover.

---

## 4. Time-to-Food (TTF) Algorithm

```
TTF = walkTime + queueWaitTime + prepTime

Where:
  walkTime     = distance(userSection, standSection) / avgWalkSpeed
  queueWait    = stand.currentQueueLength × stand.avgServiceTimeSec
  prepTime     = max(item.prepTimeSec for item in order.items)

Smart Ordering Trigger:
  Place order when: walkTime ≥ (queueWait + prepTime)
  → Food is ready exactly when user arrives = "Just-in-Time" pickup
```

---

## 5. Green-Path Exit Routing Algorithm

```
Score(gate) = w1 × (1 - congestion) 
            + w2 × (1 / walkDistance)
            + w3 × transitMatch
            + w4 × (1 / estimatedClearTime)

Where:
  w1 = 0.40  (congestion weight — most important)
  w2 = 0.25  (proximity weight)
  w3 = 0.20  (does gate connect to user's preferred transit?)
  w4 = 0.15  (how fast will congestion clear?)

→ Top-scored gate pushed via FCM notification at final whistle.
```

---

## 6. Security Rules (Firestore)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Zones: read-only for clients
    match /venues/{venueId}/zones/{zoneId} {
      allow read: if request.auth != null;
      allow write: if false; // Only Cloud Functions write
    }
    // Orders: users can create/read their own
    match /venues/{venueId}/orders/{orderId} {
      allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
      allow read: if request.auth != null && resource.data.userId == request.auth.uid;
      allow update, delete: if false;
    }
    // Chat: authenticated users can read/write
    match /venues/{venueId}/chatRooms/{sectionId}/messages/{msgId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null 
                    && request.resource.data.text.size() <= 280;
    }
    // Exit gates: read-only
    match /venues/{venueId}/exitGates/{gateId} {
      allow read: if request.auth != null;
    }
  }
}
```
