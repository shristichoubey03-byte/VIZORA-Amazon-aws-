# VIZORA — See Beyond the Weather

Presented by **NEXORA INNOVATION TEAM**.

A cartoon-style, Gen Z ClimateTech weather, fog, air-quality, and winter commute intelligence dashboard powered by real Open-Meteo APIs, OpenStreetMap + OSRM routing, Excel dataset profiling, and experimental next-hour PM2.5 machine learning benchmarks.

## Key Features
- **Landing Page & Original 3D Weather Crew**: **Foggy**, **Airi**, **Sunny**, and **Dhundhu**.
- **Overview Dashboard**: Live AQI, PM2.5, PM10, Visibility, Temperature, Humidity, Wind Speed, and Atmospheric Pressure with sparklines and source/timestamp transparency.
- **FogVision**: Animated mist layers, fog intensity alerts, and Observed vs Forecast visibility charts.
- **AirSense AI**: Pollutant tracking (AQI, PM2.5, PM10, CO, NO2, SO2, Ozone), hourly/daily patterns, and live Pearson weather-pollution correlations.
- **Weather Intelligence**: Open-Meteo current conditions, hourly outlook, and daily forecast horizon.
- **DhundhDost**: Flagship winter commute assistant combining visibility, AQI, PM2.5, temperature, humidity, wind, travel mode, and real OSRM route duration.
- **Route Intelligence**: Interactive Leaflet + OpenStreetMap map with real OSRM routing and cartoon A/B markers.
- **BestTime Predictor**: Transparent rule-based comparison across upcoming forecast windows.
- **Dataset Management (3 Excel Slots)**: Upload `.xlsx`, `.xls`, or `.csv` files to profile columns, detect missing values/duplicates, validate timestamps, and link real historical records to charts.
- **Analytics & Experimental ML**: Honest evaluation of next-hour PM2.5 prediction using Random Forest (bagged trees) and XGBoost-style gradient boosting.

## Data Transparency
No Excel files or saved `.pkl`/`.joblib` model artifacts were bundled in the starter workspace. VIZORA never fabricates environmental records — missing fields explicitly display **"Data Not Available"** and experimental ML benchmarks clearly disclose their status.

## Local Development
```bash
npm install
npm run dev
```

## Optional Python FastAPI Backend
```bash
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000
```

## AWS Deployment Configuration
- Frontend: `amplify.yml` (AWS Amplify)
- Serverless API & Storage: `aws/template.yaml` (API Gateway, Lambda, S3, DynamoDB)
