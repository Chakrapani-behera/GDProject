import asyncio
import time
import json
import random
from typing import Dict, List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
try:
    from .schemas import TelemetryFrame, ParticipantMetric, GroupMetrics, AIReport, SessionStatus
except ImportError:
    from schemas import TelemetryFrame, ParticipantMetric, GroupMetrics, AIReport, SessionStatus

app = FastAPI(title="GD Mentor AI API", version="1.0.0")

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production/vercel
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session store (Hackathon speed)
SESSIONS: Dict[str, Dict] = {}

class StartSessionRequest(BaseModel):
    session_id: str
    participants: List[str]

@app.get("/api/health")
def health_check():
    return {"status": "ok", "timestamp": time.time()}

@app.post("/api/sessions/start", status_code=status.HTTP_201_CREATED)
def start_session(req: StartSessionRequest):
    if req.session_id in SESSIONS:
        raise HTTPException(status_code=400, detail="Session already exists")
    
    SESSIONS[req.session_id] = {
        "session_id": req.session_id,
        "status": "active",
        "start_time": time.time(),
        "participants": req.participants,
        "frames": [],
        "report": None
    }
    return {"message": "Session started", "session_id": req.session_id}

@app.post("/api/sessions/{session_id}/stop")
def stop_session(session_id: str):
    if session_id not in SESSIONS:
        raise HTTPException(status_code=404, detail="Session not found")
    
    sess = SESSIONS[session_id]
    sess["status"] = "completed"
    sess["end_time"] = time.time()
    return {"message": "Session stopped", "session_id": session_id}

@app.get("/api/sessions/{session_id}/report", response_model=AIReport)
def get_report(session_id: str):
    if session_id not in SESSIONS:
        raise HTTPException(status_code=404, detail="Session not found")
    
    sess = SESSIONS[session_id]
    if sess["report"]:
        return sess["report"]
        
    # Generate mock/fallback report if none generated yet (will replace with LLM generation later)
    mock_report = AIReport(
        session_id=session_id,
        strengths=[
            "Active engagement and positive expressions from all speakers.",
            "Strong forward posture showing interest and high energy levels."
        ],
        weaknesses=[
            "Fairly high usage of filler words ('um', 'like') by some participants.",
            "Eye contact distribution was skewed; speaker 1 addressed only the left side."
        ],
        leadership_analytics="Speaker 1 initiated 3 new ideas and managed transitions well.",
        participation_analytics="Speaker 2 was relatively silent (15% talking time) but showed high eye contact/nodding engagement.",
        communication_analytics="Moderate speaking pace, but filler word frequency was elevated in periods of interruption.",
        suggestions=[
            "Distribute eye contact evenly across the group room.",
            "Try to pause instead of using fillers when structuring thoughts."
        ],
        action_plan=[
            "1. Practice 1-minute elevator pitches with a metronome to regulate pace.",
            "2. Establish eye contact checks every 30 seconds."
        ],
        generated_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    )
    sess["report"] = mock_report
    return mock_report

@app.websocket("/ws/telemetry/{session_id}")
async def telemetry_websocket(websocket: WebSocket, session_id: str):
    await websocket.accept()
    print(f"WebSocket client connected for session: {session_id}")
    
    try:
        while True:
            # Receive telemetry data or video framework payloads
            data = await websocket.receive_text()
            payload = json.loads(data)
            
            # Simple Echo back for MVP verification
            # Real telemetry logic will process the stream from CV/Speech modules
            # and append to sessions. For now, echo the sent telemetry.
            if session_id in SESSIONS:
                SESSIONS[session_id]["frames"].append(payload)
                
            await websocket.send_text(json.dumps({
                "status": "telemetry_received",
                "timestamp": time.time(),
                "echo_payload_keys": list(payload.keys())
            }))
            
    except WebSocketDisconnect:
        print(f"WebSocket client disconnected for session: {session_id}")
    except Exception as e:
        print(f"WebSocket execution error: {e}")
        await websocket.close()
