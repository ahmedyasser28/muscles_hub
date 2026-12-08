export interface UpdateTraineeProfileDto {
  dateOfBirth: string; // Format: YYYY-MM-DD (DateOnly)
  heightCm: number;    // Range 1 to 999.99
  sexCategory?: string; // Max 30 chars
  timeZoneId?: string;  // Max 100 chars
}

export interface TraineeProfileDto {
  traineeId: number;
  dateOfBirth: string;
  heightCm: number;
  sexCategory?: string;
  timeZoneId?: string;
}

export interface UpdateCoachProfileDto {
  professionalTitle?: string; // Max 120 chars
  bio?: string;               // Max 2000 chars
  qualifications?: string;    // Max 2000 chars
  specialties?: string;       // Max 1000 chars
}

export interface CoachProfileDto {
  coachId: number;
  professionalTitle?: string;
  bio?: string;
  qualifications?: string;
  specialties?: string;
}

export type CoachProfileResponseDto = CoachProfileDto;
export type TraineeProfileResponseDto = TraineeProfileDto;

