/**
 * Live Runtime End-to-End API and Authorization Verification Script
 * Tests directly against the active Muscles Hub .NET Backend on http://192.168.1.125:5137
 */

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.125:5137';

interface VerificationResult {
  step: string;
  endpoint: string;
  method: string;
  expectedStatus: number;
  actualStatus: number;
  status: 'PASS' | 'FAIL';
  detail: string;
}

const results: VerificationResult[] = [];

async function apiRequest<T = any>(
  path: string,
  method: string,
  body?: any,
  token?: string
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data: any = null;
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    try {
      data = await res.text();
    } catch {
      data = null;
    }
  }

  return { status: res.status, data };
}

function record(
  step: string,
  endpoint: string,
  method: string,
  expectedStatus: number,
  actualStatus: number,
  detail: string
) {
  const pass = expectedStatus === actualStatus;
  results.push({
    step,
    endpoint,
    method,
    expectedStatus,
    actualStatus,
    status: pass ? 'PASS' : 'FAIL',
    detail,
  });
}

async function run() {
  console.log(`\n======================================================`);
  console.log(`Starting Muscles Hub Trainee Runtime API Verification`);
  console.log(`Backend Target URL: ${API_BASE_URL}`);
  console.log(`======================================================\n`);

  const uniqueId = Date.now().toString().slice(-6);
  const testEmail = `verify.trainee.${uniqueId}@test.muscleshub.com`;
  const testPassword = 'Password@123456';
  const testFullName = `Verify Trainee ${uniqueId}`;

  // 1. Register new Trainee account
  console.log(`[1] Registering isolated test account: ${testEmail}...`);
  const regRes = await apiRequest('/api/Auth/register', 'POST', {
    email: testEmail,
    password: testPassword,
    fullName: testFullName,
  });
  record(
    'Registration',
    '/api/Auth/register',
    'POST',
    200,
    regRes.status,
    `Role: ${regRes.data?.role}, isProfileComplete: ${regRes.data?.isProfileComplete}`
  );

  const token = regRes.data?.token;
  const userId = regRes.data?.userId;

  if (!token || !userId) {
    console.error('Fatal: Failed to obtain token from registration.', regRes);
    process.exit(1);
  }

  // 2. Initial Profile Status
  console.log(`[2] Checking initial profile status for user ${userId}...`);
  const statusRes = await apiRequest('/api/Auth/profile-status', 'GET', undefined, token);
  record(
    'Profile Status (Pre-Completion)',
    '/api/Auth/profile-status',
    'GET',
    200,
    statusRes.status,
    `Verified profile complete = ${statusRes.data?.isProfileComplete}`
  );

  // 3. Complete Trainee Profile
  console.log(`[3] Submitting Trainee profile onboarding...`);
  const profileRes = await apiRequest(
    '/api/nutrition/trainees/profile',
    'POST',
    {
      dateOfBirth: '1998-07-20',
      heightCm: 180,
      sexCategory: 'Male',
      timeZoneId: 'Africa/Cairo',
    },
    token
  );
  record(
    'Profile Completion',
    '/api/nutrition/trainees/profile',
    'POST',
    201,
    profileRes.status,
    `Profile ID: ${profileRes.data?.traineeId}, Height: ${profileRes.data?.heightCm}cm`
  );

  // 4. Verify Post-Completion Status
  console.log(`[4] Verifying updated profile status...`);
  const updatedStatusRes = await apiRequest('/api/Auth/profile-status', 'GET', undefined, token);
  record(
    'Profile Status (Post-Completion)',
    '/api/Auth/profile-status',
    'GET',
    200,
    updatedStatusRes.status,
    `Profile complete = ${updatedStatusRes.data?.isProfileComplete}`
  );

  // 5. Workout Plans
  console.log(`[5] Querying assigned workout plans...`);
  const plansRes = await apiRequest('/api/Plans', 'GET', undefined, token);
  record(
    'Get Workout Plans',
    '/api/Plans',
    'GET',
    200,
    plansRes.status,
    `Found ${Array.isArray(plansRes.data) ? plansRes.data.length : 0} assigned plans`
  );

  // 6. Food Intake Lifecycle (CRUD)
  console.log(`[6] Testing Food Intake Meal and Food CRUD...`);
  const createMealRes = await apiRequest(
    `/api/nutrition/trainees/${userId}/intake-meals`,
    'POST',
    {
      mealNameSnapshot: 'Pre-Workout Oats & Whey',
      consumedAtUtc: new Date().toISOString(),
      notes: 'Clean carbs before training session',
    },
    token
  );
  record(
    'Create Intake Meal',
    `/api/nutrition/trainees/${userId}/intake-meals`,
    'POST',
    201,
    createMealRes.status,
    `Meal ID: ${createMealRes.data?.id}`
  );

  const mealId = createMealRes.data?.id;

  if (mealId) {
    const addFoodRes = await apiRequest(
      `/api/nutrition/intake-meals/${mealId}/foods`,
      'POST',
      {
        foodNameSnapshot: 'Rolled Oats',
        quantity: 120,
        unit: 'g',
        calories: 450,
        proteinGrams: 18,
        carbohydrateGrams: 80,
        fatGrams: 8,
      },
      token
    );
    record(
      'Add Intake Food',
      `/api/nutrition/intake-meals/${mealId}/foods`,
      'POST',
      200,
      addFoodRes.status,
      `Food Log ID: ${addFoodRes.data?.id}, Calories: ${addFoodRes.data?.calories}`
    );

    const foodLogId = addFoodRes.data?.id;

    if (foodLogId) {
      const deleteFoodRes = await apiRequest(
        `/api/nutrition/intake-foods/${foodLogId}`,
        'DELETE',
        undefined,
        token
      );
      record(
        'Delete Intake Food',
        `/api/nutrition/intake-foods/${foodLogId}`,
        'DELETE',
        204,
        deleteFoodRes.status,
        `Removed food log ${foodLogId}`
      );
    }

    const deleteMealRes = await apiRequest(
      `/api/nutrition/trainees/${userId}/intake-meals/${mealId}`,
      'DELETE',
      undefined,
      token
    );
    record(
      'Delete Intake Meal',
      `/api/nutrition/trainees/${userId}/intake-meals/${mealId}`,
      'DELETE',
      204,
      deleteMealRes.status,
      `Removed intake meal ${mealId}`
    );
  }

  // 7. Nutrition Read-Only Endpoints
  console.log(`[7] Testing Read-Only Nutrition Endpoints...`);
  const assessmentsRes = await apiRequest(
    `/api/nutrition/trainees/${userId}/assessments`,
    'GET',
    undefined,
    token
  );
  record(
    'Get InBody Assessments',
    `/api/nutrition/trainees/${userId}/assessments`,
    'GET',
    200,
    assessmentsRes.status,
    `Assessments count: ${Array.isArray(assessmentsRes.data) ? assessmentsRes.data.length : 0}`
  );

  const calculationsRes = await apiRequest(
    `/api/nutrition/trainees/${userId}/calculations`,
    'GET',
    undefined,
    token
  );
  record(
    'Get Nutrition Calculations',
    `/api/nutrition/trainees/${userId}/calculations`,
    'GET',
    200,
    calculationsRes.status,
    `Calculations count: ${Array.isArray(calculationsRes.data) ? calculationsRes.data.length : 0}`
  );

  const nutPlansRes = await apiRequest(
    `/api/nutrition/trainees/${userId}/plans`,
    'GET',
    undefined,
    token
  );
  record(
    'Get Nutrition Plans',
    `/api/nutrition/trainees/${userId}/plans`,
    'GET',
    200,
    nutPlansRes.status,
    `Nutrition plans count: ${Array.isArray(nutPlansRes.data) ? nutPlansRes.data.length : 0}`
  );

  // 8. Authorization Safeguards (Must Reject Trainee from Modifying Coach/Admin Resources)
  console.log(`[8] Testing Authorization Bounds (Negative Checks)...`);
  const createAssessRes = await apiRequest(
    `/api/nutrition/trainees/${userId}/assessments`,
    'POST',
    {
      weightKg: 85,
      bodyFatPercentage: 15,
      skeletalMuscleMassKg: 40,
      basalMetabolicRateCalories: 1900,
    },
    token
  );
  record(
    'Auth Block: Create Assessment',
    `/api/nutrition/trainees/${userId}/assessments`,
    'POST',
    403,
    createAssessRes.status,
    `Trainee forbidden from recording assessment (Status ${createAssessRes.status})`
  );

  const createCalcRes = await apiRequest(
    `/api/nutrition/trainees/${userId}/calculations`,
    'POST',
    {
      inBodyAssessmentId: 1,
      activityLevel: 'Moderate',
      goal: 'Maintain',
    },
    token
  );
  record(
    'Auth Block: Create Calculation',
    `/api/nutrition/trainees/${userId}/calculations`,
    'POST',
    403,
    createCalcRes.status,
    `Trainee forbidden from creating calculation (Status ${createCalcRes.status})`
  );

  const createPlanRes = await apiRequest(
    `/api/nutrition/trainees/${userId}/plans`,
    'POST',
    {
      title: 'Hacked Nutrition Plan',
      targetCalories: 2500,
      targetProteinGrams: 200,
      targetCarbsGrams: 250,
      targetFatGrams: 70,
    },
    token
  );
  record(
    'Auth Block: Create Nutrition Plan',
    `/api/nutrition/trainees/${userId}/plans`,
    'POST',
    403,
    createPlanRes.status,
    `Trainee forbidden from creating nutrition plan (Status ${createPlanRes.status})`
  );

  // 9. Coach Browsing, Assignment Request & Complaints
  console.log(`[9] Testing Coach Browsing, Assignment Request & Complaints...`);
  const coachesRes = await apiRequest('/api/Coaches', 'GET', undefined, token);
  record(
    'Browse Coaches',
    '/api/Coaches',
    'GET',
    200,
    coachesRes.status,
    `Available coaches: ${Array.isArray(coachesRes.data) ? coachesRes.data.length : 0}`
  );

  const availableCoaches = Array.isArray(coachesRes.data) ? coachesRes.data : [];
  if (availableCoaches.length > 0) {
    const coachId = availableCoaches[0].id;
    console.log(`Found Coach #${coachId} (${availableCoaches[0].fullName}). Submitting request...`);

    const submitReqRes = await apiRequest(
      '/api/requests',
      'POST',
      {
        coachId,
        notes: 'Verification test: requesting coaching plan for upcoming powerlifting meet.',
      },
      token
    );
    record(
      'Submit Assignment Request',
      '/api/requests',
      'POST',
      201,
      submitReqRes.status,
      `Request ID: ${submitReqRes.data?.id}, Status: ${submitReqRes.data?.status}`
    );

    const requestId = submitReqRes.data?.id;

    const myPendingRes = await apiRequest('/api/requests/my-pending', 'GET', undefined, token);
    record(
      'Get My Pending Request',
      '/api/requests/my-pending',
      'GET',
      200,
      myPendingRes.status,
      `Pending Request ID: ${myPendingRes.data?.id}`
    );

    if (requestId) {
      const cancelReqRes = await apiRequest(`/api/requests/${requestId}`, 'DELETE', undefined, token);
      record(
        'Cancel Assignment Request',
        `/api/requests/${requestId}`,
        'DELETE',
        200,
        cancelReqRes.status,
        `Cancelled request #${requestId}`
      );
    }

    const complaintRes = await apiRequest(
      '/api/complaints',
      'POST',
      {
        coachId,
        subject: 'Verification Check: Response Delay',
        description: 'Test complaint filed by Trainee regarding communication responsiveness.',
      },
      token
    );
    record(
      'Submit Complaint',
      '/api/complaints',
      'POST',
      201,
      complaintRes.status,
      `Complaint ID: ${complaintRes.data?.id}, Status: ${complaintRes.data?.status}`
    );

    const complaintsListRes = await apiRequest(
      `/api/trainees/${userId}/complaints`,
      'GET',
      undefined,
      token
    );
    record(
      'Get Trainee Complaints',
      `/api/trainees/${userId}/complaints`,
      'GET',
      200,
      complaintsListRes.status,
      `Complaints count: ${Array.isArray(complaintsListRes.data) ? complaintsListRes.data.length : 0}`
    );
  }

  // 10. Summary Report
  console.log(`\n======================================================`);
  console.log(`Live Runtime API Verification Results Summary`);
  console.log(`======================================================\n`);

  console.table(
    results.map((r) => ({
      Step: r.step,
      Method: r.method,
      Endpoint: r.endpoint,
      Expected: r.expectedStatus,
      Actual: r.actualStatus,
      Result: r.status,
      Detail: r.detail,
    }))
  );

  const failCount = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\nTotal Checks: ${results.length} | Passed: ${results.length - failCount} | Failed: ${failCount}\n`);

  if (failCount > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Unhandled verification error:', err);
  process.exit(1);
});
