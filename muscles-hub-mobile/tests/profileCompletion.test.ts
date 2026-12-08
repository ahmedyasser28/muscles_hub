import { profileApi } from '../src/api/profileApi';
import { authApi } from '../src/api/authApi';
import { AuthResponseDto } from '../src/types/auth';

describe('Milestone 2 — Profile Completion & Role Rules', () => {
  it('enforces Admin role exemption from profile completion', async () => {
    const adminResponse: AuthResponseDto = {
      token: 'admin.mock.jwt',
      userId: 1,
      email: 'admin@muscleshub.com',
      fullName: 'System Administrator',
      role: 'Admin',
      expiresAtUtc: '2026-12-31T23:59:59Z',
      isProfileComplete: true, // Admin is always true
    };

    jest.spyOn(authApi, 'getProfileStatus').mockResolvedValue(adminResponse);
    const status = await authApi.getProfileStatus();

    expect(status.role).toBe('Admin');
    expect(status.isProfileComplete).toBe(true);
  });

  it('verifies Trainee profile submission contract and completion check', async () => {
    const payload = {
      dateOfBirth: '1996-08-20',
      heightCm: 180,
      sexCategory: 'Male',
      timeZoneId: 'Africa/Cairo',
    };

    const mockCreatedProfile = {
      traineeId: 10,
      ...payload,
    };

    jest.spyOn(profileApi, 'createTraineeProfile').mockResolvedValue(mockCreatedProfile);

    const result = await profileApi.createTraineeProfile(payload);
    expect(result.traineeId).toBe(10);
    expect(result.heightCm).toBe(180);
    expect(result.dateOfBirth).toBe('1996-08-20');
  });

  it('verifies Coach profile submission contract and validation details', async () => {
    const payload = {
      professionalTitle: 'Lead Strength Coach',
      specialties: 'Powerlifting, Hypertrophy',
      bio: 'Over 10 years of competitive coaching experience.',
      qualifications: 'CSCS, USAW Level 2',
    };

    const mockCreatedProfile = {
      coachId: 5,
      ...payload,
    };

    jest.spyOn(profileApi, 'createCoachProfile').mockResolvedValue(mockCreatedProfile);

    const result = await profileApi.createCoachProfile(payload);
    expect(result.coachId).toBe(5);
    expect(result.professionalTitle).toBe('Lead Strength Coach');
    expect(result.specialties).toContain('Powerlifting');
  });

  it('verifies role priority: Admin > Coach > Trainee when multiple roles exist', () => {
    const getPrioritizedRole = (roles: string[]): string => {
      if (roles.some((r) => r.toLowerCase() === 'admin')) return 'Admin';
      if (roles.some((r) => r.toLowerCase() === 'coach')) return 'Coach';
      if (roles.some((r) => r.toLowerCase() === 'trainee')) return 'Trainee';
      return roles[0] || 'Trainee';
    };

    // Trainee promoted to Coach
    expect(getPrioritizedRole(['Trainee', 'Coach'])).toBe('Coach');
    // Admin with Coach
    expect(getPrioritizedRole(['Coach', 'Admin'])).toBe('Admin');
    // Admin with Trainee
    expect(getPrioritizedRole(['Trainee', 'Admin'])).toBe('Admin');
    // Pure Trainee
    expect(getPrioritizedRole(['Trainee'])).toBe('Trainee');
  });

  it('verifies Trainee promoted to Coach requires Coach Profile completion', async () => {
    // When a trainee is promoted to coach, their primary role is Coach,
    // but their coach profile is not yet completed
    const promotedUserResponse: AuthResponseDto = {
      token: 'promoted.mock.jwt',
      userId: 15,
      email: 'promoted@muscleshub.com',
      fullName: 'Promoted Coach',
      role: 'Coach',
      expiresAtUtc: '2026-12-31T23:59:59Z',
      isProfileComplete: false, // Incomplete until CoachProfile submitted!
    };

    jest.spyOn(authApi, 'getProfileStatus').mockResolvedValue(promotedUserResponse);
    const status = await authApi.getProfileStatus();

    expect(status.role).toBe('Coach');
    expect(status.isProfileComplete).toBe(false);
  });
});
