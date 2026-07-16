from pydantic import BaseModel, Field
from typing import List, Optional, Dict

class ParticipantMetric(BaseModel):
    participant_id: str = Field(..., description="Unique ID for participant (e.g., '1', '2')")
    name: str = Field(..., description="Participant label or detected name")
    
    # Speaking Metrics
    speaking_time: float = Field(0.0, description="Total speaking time (seconds)")
    speaking_pace: float = Field(0.0, description="Estimated speaking pace (words per minute)")
    filler_words_count: int = Field(0, description="Number of filler words detected")
    longest_speaking_turn: float = Field(0.0, description="Longest single turn in seconds")
    interruption_count: int = Field(0, description="Number of times this user interrupted others")
    
    # Visual Metrics
    smile_count: int = Field(0, description="Number of smiles detected")
    blink_count: int = Field(0, description="Number of blinks detected")
    nod_count: int = Field(0, description="Number of nods detected")
    hand_gesture_count: int = Field(0, description="Number of hand gestures detected")
    
    # Posture
    lean_forward_duration: float = Field(0.0, description="Time in seconds leaning forward")
    lean_back_duration: float = Field(0.0, description="Time in seconds leaning back")
    
    # Gaze / Eye contact
    gaze_forward_duration: float = Field(0.0, description="Duration looking at the camera/group (seconds)")
    gaze_looking_down_duration: float = Field(0.0, description="Duration looking down (seconds)")
    gaze_looking_away_duration: float = Field(0.0, description="Duration looking away (seconds)")
    
    # Computed Scores (0-100)
    engagement_score: float = Field(0.0, description="Computed engagement score from telemetry")
    participation_score: float = Field(0.0, description="Computed participation score from speaking time share")
    confidence_score: float = Field(0.0, description="Estimated confidence score based on gaze, posture and gestures")

class GroupMetrics(BaseModel):
    discussion_time: float = Field(0.0, description="Total elapsed discussion time (seconds)")
    speaking_distribution: Dict[str, float] = Field(default_factory=dict, description="Mapped speaking shares (participant_id -> percentage)")
    eye_contact_distribution: Dict[str, float] = Field(default_factory=dict, description="Mapped gaze shares (participant_id -> percentage)")
    overall_engagement_score: float = Field(0.0, description="Average group engagement score (0-100)")
    overall_participation_score: float = Field(0.0, description="Gini-like index of speaking fairness/participation balance (0-100)")

class TelemetryFrame(BaseModel):
    session_id: str
    timestamp: float
    participant_metrics: List[ParticipantMetric]
    group_metrics: GroupMetrics
    live_coaching_alerts: List[str] = Field(default_factory=list, description="Array of live alerts/advice generated in this frame")

class AIReportSection(BaseModel):
    title: str
    content: str

class AIReport(BaseModel):
    session_id: str
    strengths: List[str]
    weaknesses: List[str]
    leadership_analytics: str
    participation_analytics: str
    communication_analytics: str
    suggestions: List[str]
    action_plan: List[str]
    generated_at: str

class SessionStatus(BaseModel):
    session_id: str
    status: str  # active, completed, idle
    elapsed_time: float
    participant_count: int
