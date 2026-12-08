/**
 * Comprehensive Muscles Hub Live Runtime Verification Script
 * Validates against active .NET backend at http://192.168.1.125:5137
 */

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.125:5137';

const results = [];

async function apiRequest(path, method, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try { data = await res.json(); } catch { data = null; }
  } else {
    try { data = await res.text(); } catch { data = null; }
  }

  return { status: res.status, data };
}

function record(step, endpoint, method, expectedStatus, actualStatus, detail) {
  let pass = false;
  if (Array.isArray(expectedStatus)) {
    pass = expectedStatus.includes(actualStatus);
  } else {
    pass = expectedStatus === actualStatus;
  }

  results.push({
    step,
    endpoint,
    method,
    expectedStatus: Array.isArray(expectedStatus) ? expectedStatus.join('/') : expectedStatus,
    actualStatus,
    status: pass ? 'PASS' : 'FAIL',
    detail,
  });
}

async function run() {
  console.log(`\n======================================================`);
  console.log(`Starting Muscles Hub Trainee Runtime API Verification`);
  console.log(`Target Backend URL: ${API_BASE_URL}`);
  console.log(`======================================================\n`);

  // PART 1: NEW USER REGISTRATION & MANDATORY PROFILE COMPLETION
  const uniqueId = Date.now().toString().slice(-6);
  const newEmail = `verify.trainee.${uniqueId}@test.muscleshub.com`;
  const newPassword = 'Password@123456';
  const newFullName = `Verify Trainee ${uniqueId}`;

  console.log(`[1] Registering isolated test Trainee account: ${newEmail}...`);
  const regRes = await apiRequest('/api/Auth/register', 'POST', {
    email: newEmail,
    password: newPassword,
    fullName: newFullName,
  });
  record(
    '1. Trainee Registration',
    '/api/Auth/register',
    'POST',
    200,
    regRes.status,
    `Role: ${regRes.data?.role}, ProfileComplete: ${regRes.data?.isProfileComplete}`
  );

  const newToken = regRes.data?.token;
  const newUserId = regRes.data?.userId;

  console.log(`[2] Verifying initial profile status (Pre-Completion)...`);
  const preStatus = await apiRequest('/api/Auth/profile-status', 'GET', undefined, newToken);
  record(
    '2. Profile Status (Pre-Completion)',
    '/api/Auth/profile-status',
    'GET',
    200,
    preStatus.status,
    `ProfileComplete = ${preStatus.data?.isProfileComplete} (Redirect to Onboarding)`
  );

  console.log(`[3] Completing Trainee profile onboarding...`);
  const profileRes = await apiRequest(
    '/api/nutrition/trainees/profile',
    'POST',
    {
      dateOfBirth: '1998-05-12',
      heightCm: 182,
      sexCategory: 'Male',
      timeZoneId: 'Africa/Cairo',
    },
    newToken
  );
  record(
    '3. Complete Profile',
    '/api/nutrition/trainees/profile',
    'POST',
    201,
    profileRes.status,
    `Profile ID: ${profileRes.data?.traineeId}, Height: ${profileRes.data?.heightCm}cm`
  );

  console.log(`[4] Verifying updated profile status (Post-Completion)...`);
  const postStatus = await apiRequest('/api/Auth/profile-status', 'GET', undefined, newToken);
  record(
    '4. Profile Status (Post-Completion)',
    '/api/Auth/profile-status',
    'GET',
    200,
    postStatus.status,
    `ProfileComplete = ${postStatus.data?.isProfileComplete} (Authorized for Dashboard)`
  );

  // PART 2: WORKOUT PLAN EXECUTION & SESSION TRACKING
  console.log(`[5] Logging in with athlete account to test workout execution...`);
  const loginRes = await apiRequest('/api/Auth/login', 'POST', {
    email: 'athlete_1793541361556@muscleshub.com',
    password: 'Password123!',
  });
  record(
    '5. Trainee Login (Active Plan Account)',
    '/api/Auth/login',
    'POST',
    200,
    loginRes.status,
    `Logged in Trainee #${loginRes.data?.userId} (${loginRes.data?.role})`
  );

  const traineeToken = loginRes.data?.token;
  const traineeId = loginRes.data?.userId;

  console.log(`[6] Querying assigned workout plans for Trainee #${traineeId}...`);
  const plansRes = await apiRequest('/api/Plans', 'GET', undefined, traineeToken);
  record(
    '6. Fetch Workout Plans',
    '/api/Plans',
    'GET',
    200,
    plansRes.status,
    `Assigned plans: ${plansRes.data?.length || 0} plans`
  );

  if (Array.isArray(plansRes.data) && plansRes.data.length > 0) {
    const plan = plansRes.data[0];
    console.log(`Using Plan #${plan.id} ("${plan.name}"). Fetching plan days...`);

    const daysRes = await apiRequest(`/api/plans/${plan.id}/days`, 'GET', undefined, traineeToken);
    record(
      '7. Fetch Plan Days',
      `/api/plans/${plan.id}/days`,
      'GET',
      200,
      daysRes.status,
      `Days count: ${daysRes.data?.length || 0}`
    );

    if (Array.isArray(daysRes.data) && daysRes.data.length > 0) {
      const day = daysRes.data[0];
      console.log(`Starting workout session for Plan #${plan.id}, Day #${day.id} ("${day.name}")...`);

      const startSessionRes = await apiRequest(
        `/api/plans/${plan.id}/days/${day.id}/sessions`,
        'POST',
        {},
        traineeToken
      );
      record(
        '8. Start Workout Session',
        `/api/plans/${plan.id}/days/${day.id}/sessions`,
        'POST',
        [200, 201],
        startSessionRes.status,
        `Session ID: ${startSessionRes.data?.id}, Status: ${startSessionRes.data?.status}`
      );

      const sessionId = startSessionRes.data?.id;

      if (sessionId) {
        // Record performance for a set
        console.log(`Recording performance for Session #${sessionId}...`);
        const perfRes = await apiRequest(
          `/api/sessions/${sessionId}/performances`,
          'POST',
          {
            planExerciseSetId: 4,
            actualReps: 10,
            actualWeightKg: 60.0,
          },
          traineeToken
        );
        record(
          '9. Record Exercise Performance',
          `/api/sessions/${sessionId}/performances`,
          'POST',
          200,
          perfRes.status,
          `Logged: 10 reps @ 60.0 kg`
        );

        // Complete the workout session
        console.log(`Completing Session #${sessionId}...`);
        const completeRes = await apiRequest(
          `/api/sessions/${sessionId}/complete`,
          'POST',
          { notes: 'Runtime verification: Completed all scheduled sets cleanly.' },
          traineeToken
        );
        record(
          '10. Complete Workout Session',
          `/api/sessions/${sessionId}/complete`,
          'POST',
          200,
          completeRes.status,
          `Session Completed! Status: ${completeRes.data?.status}`
        );

        // Fetch session report
        console.log(`Fetching report for completed Session #${sessionId}...`);
        const reportRes = await apiRequest(
          `/api/sessions/${sessionId}/report`,
          'GET',
          undefined,
          traineeToken
        );
        record(
          '11. Fetch Session Summary Report',
          `/api/sessions/${sessionId}/report`,
          'GET',
          200,
          reportRes.status,
          `Duration: ${Math.round(reportRes.data?.durationMinutes || 0)} min, Volume: ${Math.round(reportRes.data?.totalVolumeKg || 0)} kg, Sets: ${reportRes.data?.performancesCount}`
        );
      }
    }
  }

  // PART 3: NUTRITION & FOOD INTAKE CRUD
  console.log(`[12] Testing Food Intake lifecycle for Trainee #${newUserId}...`);
  const createMealRes = await apiRequest(
    `/api/nutrition/trainees/${newUserId}/intake-meals`,
    'POST',
    {
      mealNameSnapshot: 'Lunch - Grilled Chicken & Basmati Rice',
      consumedAtUtc: new Date().toISOString(),
      notes: 'High protein recovery meal',
    },
    newToken
  );
  record(
    '12. Create Intake Meal',
    `/api/nutrition/trainees/${newUserId}/intake-meals`,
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
        foodNameSnapshot: 'Chicken Breast (Cooked)',
        quantity: 200,
        unit: 'g',
        calories: 330,
        proteinGrams: 62,
        carbohydrateGrams: 0,
        fatGrams: 7,
      },
      newToken
    );
    record(
      '13. Add Food Item with Nutrition Snapshot',
      `/api/nutrition/intake-meals/${mealId}/foods`,
      'POST',
      200,
      addFoodRes.status,
      `Food ID: ${addFoodRes.data?.id}, ${addFoodRes.data?.quantity}${addFoodRes.data?.unit} = ${addFoodRes.data?.calories} kcal`
    );

    const foodLogId = addFoodRes.data?.id;

    if (foodLogId) {
      const deleteFoodRes = await apiRequest(
        `/api/nutrition/intake-foods/${foodLogId}`,
        'DELETE',
        undefined,
        newToken
      );
      record(
        '14. Delete Food Item',
        `/api/nutrition/intake-foods/${foodLogId}`,
        'DELETE',
        204,
        deleteFoodRes.status,
        `Deleted food item ${foodLogId}`
      );
    }

    const deleteMealRes = await apiRequest(
      `/api/nutrition/trainees/${newUserId}/intake-meals/${mealId}`,
      'DELETE',
      undefined,
      newToken
    );
    record(
      '15. Delete Intake Meal',
      `/api/nutrition/trainees/${newUserId}/intake-meals/${mealId}`,
      'DELETE',
      204,
      deleteMealRes.status,
      `Deleted intake meal ${mealId}`
    );
  }

  // PART 4: READ-ONLY NUTRITION ASSESSMENTS & PLANS
  console.log(`[16] Querying InBody Assessments & Calculations (Read-Only)...`);
  const inbodyRes = await apiRequest(
    `/api/nutrition/trainees/${newUserId}/assessments`,
    'GET',
    undefined,
    newToken
  );
  record(
    '16. Fetch InBody Assessments',
    `/api/nutrition/trainees/${newUserId}/assessments`,
    'GET',
    200,
    inbodyRes.status,
    `Assessments count: ${inbodyRes.data?.length || 0} (Read-only)`
  );

  const calcRes = await apiRequest(
    `/api/nutrition/trainees/${newUserId}/calculations`,
    'GET',
    undefined,
    newToken
  );
  record(
    '17. Fetch Nutrition Calculations',
    `/api/nutrition/trainees/${newUserId}/calculations`,
    'GET',
    200,
    calcRes.status,
    `Calculations count: ${calcRes.data?.length || 0} (Read-only)`
  );

  const nutPlanRes = await apiRequest(
    `/api/nutrition/trainees/${newUserId}/plans`,
    'GET',
    undefined,
    newToken
  );
  record(
    '18. Fetch Nutrition Plans',
    `/api/nutrition/trainees/${newUserId}/plans`,
    'GET',
    200,
    nutPlanRes.status,
    `Nutrition plans count: ${nutPlanRes.data?.length || 0} (Read-only)`
  );

  // PART 5: AUTHORIZATION SAFEGUARDS (NEGATIVE SECURITY TESTS)
  console.log(`[19] Verifying Trainee Authorization Boundaries (Expect 400/403/404)...`);
  const hackAssessRes = await apiRequest(
    `/api/nutrition/trainees/${newUserId}/assessments`,
    'POST',
    { weightKg: 90, bodyFatPercentage: 12 },
    newToken
  );
  record(
    '19. Auth Guard: Trainee cannot create InBody Assessment',
    `/api/nutrition/trainees/${newUserId}/assessments`,
    'POST',
    [400, 403],
    hackAssessRes.status,
    `Blocked (Status ${hackAssessRes.status})`
  );

  const hackCalcRes = await apiRequest(
    `/api/nutrition/trainees/${newUserId}/calculations`,
    'POST',
    { activityFactor: 1.5, goalAdjustmentPercent: 0 },
    newToken
  );
  record(
    '20. Auth Guard: Trainee cannot create Nutrition Calculation',
    `/api/nutrition/trainees/${newUserId}/calculations`,
    'POST',
    [400, 403, 404],
    hackCalcRes.status,
    `Blocked (Status ${hackCalcRes.status})`
  );

  const hackPlanRes = await apiRequest(
    `/api/nutrition/trainees/${newUserId}/plans`,
    'POST',
    { title: 'Self-Assigned Plan' },
    newToken
  );
  record(
    '21. Auth Guard: Trainee cannot create Nutrition Plan',
    `/api/nutrition/trainees/${newUserId}/plans`,
    'POST',
    [403, 404],
    hackPlanRes.status,
    `Blocked (Status ${hackPlanRes.status})`
  );

  // PART 6: COACH BROWSING, ASSIGNMENT REQUESTS & COMPLAINTS
  console.log(`[22] Browsing available coaches...`);
  const coachesRes = await apiRequest('/api/Coaches', 'GET', undefined, newToken);
  record(
    '22. Browse Coaches',
    '/api/Coaches',
    'GET',
    200,
    coachesRes.status,
    `Available coaches: ${coachesRes.data?.length || 0}`
  );

  const coachList = Array.isArray(coachesRes.data) ? coachesRes.data : [];
  if (coachList.length > 0) {
    const coach = coachList[0];
    console.log(`Submitting coaching assignment request to Coach #${coach.id} (${coach.fullName})...`);

    const reqRes = await apiRequest(
      '/api/requests',
      'POST',
      {
        coachId: coach.id,
        notes: 'Verification test: requesting coaching plan for upcoming powerlifting meet.',
      },
      newToken
    );
    record(
      '23. Submit Coach Assignment Request',
      '/api/requests',
      'POST',
      201,
      reqRes.status,
      `Request ID: ${reqRes.data?.id}, Status: ${reqRes.data?.status}`
    );

    const reqId = reqRes.data?.id;

    const pendingRes = await apiRequest('/api/requests/my-pending', 'GET', undefined, newToken);
    record(
      '24. Get Pending Assignment Request',
      '/api/requests/my-pending',
      'GET',
      200,
      pendingRes.status,
      `Pending request found for Coach #${pendingRes.data?.coachId}`
    );

    if (reqId) {
      const cancelRes = await apiRequest(`/api/requests/${reqId}`, 'DELETE', undefined, newToken);
      record(
        '25. Cancel Assignment Request',
        `/api/requests/${reqId}`,
        'DELETE',
        200,
        cancelRes.status,
        `Cancelled request #${reqId}`
      );
    }

    const complaintRes = await apiRequest(
      '/api/complaints',
      'POST',
      {
        coachId: coach.id,
        subject: 'Communication Response Test',
        description: 'Trainee test complaint submitted for administrative review.',
      },
      newToken
    );
    record(
      '26. Submit Coach Complaint',
      '/api/complaints',
      'POST',
      201,
      complaintRes.status,
      `Complaint ID: ${complaintRes.data?.id}, Status: ${complaintRes.data?.status}`
    );

    const complaintsRes = await apiRequest(
      `/api/trainees/${newUserId}/complaints`,
      'GET',
      undefined,
      newToken
    );
    record(
      '27. Get Trainee Complaints History',
      `/api/trainees/${newUserId}/complaints`,
      'GET',
      200,
      complaintsRes.status,
      `Complaints registered: ${complaintsRes.data?.length || 0}`
    );
  }

  // SUMMARY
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
  console.error('Fatal execution error:', err);
  process.exit(1);
});
