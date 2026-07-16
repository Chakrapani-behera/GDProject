export interface ParticipantMetric {
  participant_id: string;
  name: string;
  speaking_time: number;
  speaking_pace: number;
  filler_words_count: number;
  longest_speaking_turn: number;
  interruption_count: number;
  smile_count: number;
  blink_count: number;
  nod_count: number;
  hand_gesture_count: number;
  lean_forward_duration: number;
  lean_back_duration: number;
  gaze_forward_duration: number;
  gaze_looking_down_duration: number;
  gaze_looking_away_duration: number;
  engagement_score: number;
  participation_score: number;
  confidence_score: number;
}

export interface GroupMetrics {
  discussion_time: number;
  speaking_distribution: Record<string, number>;
  eye_contact_distribution: Record<string, number>;
  overall_engagement_score: number;
  overall_participation_score: number;
}

export interface TelemetryFrame {
  session_id: string;
  timestamp: number;
  participant_metrics: ParticipantMetric[];
  group_metrics: GroupMetrics;
  live_coaching_alerts: string[];
}

export interface AIReport {
  session_id: string;
  strengths: string[];
  weaknesses: string[];
  leadership_analytics: string;
  participation_analytics: string;
  communication_analytics: string;
  suggestions: string[];
  action_plan: string[];
  generated_at: string;
}
