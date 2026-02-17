export interface Participant {
  id: number;
  email: string;
  full_name: string;
  team_id: number | null;
  is_captain: boolean;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  participant: Participant;
}

/** @deprecated Schools are now from translations; kept for themes API if needed */
export interface School {
  id: number;
  name: string;
  city?: string;
}

export interface TeamMember {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  telegram_username: string;
  school: string | null;
  grade: number;
  is_captain: boolean;
}

export interface Team {
  id: number;
  name: string;
  status: string;
  current_checkpoint: number;
  is_captain: boolean;
  hackathon_start_time: string | null;
  participation_confirmed: boolean;
  theme: string | null;
}

export interface TeamDetail {
  team: Team;
  members: TeamMember[];
}

export interface CheckpointStatus {
  checkpoint_number: number;
  status: string | null;
  submitted_at: string | null;
  submission_data: Record<string, unknown> | null;
  deadline: string | null;
  time_remaining: string | null;
  admin_comment: string | null;
  rejection_reason: string | null;
}

export interface CheckpointStatusResponse {
  checkpoints: CheckpointStatus[];
  deadlines: Record<string, string | null>;
}

export interface JuryTeam {
  team_id: number;
  team_name: string;
  theme: string | null;
  captain_name: string;
  scored: boolean;
  score: number | null;
}

export interface AdminTeam {
  team_id: number;
  team_name: string;
  captain_name: string;
  captain_email: string;
  status: string;
  current_checkpoint: number;
  participation_confirmed: boolean;
  created_at: string;
}

export interface TeamMemberInput {
  email: string;
  full_name: string;
  phone: string;
  telegram_username: string;
  school: string;
  grade: number;
}
