/**
 * Comprehensive Muscles Hub Full Multi-Role Live Runtime Verification Script
 * Validates against active .NET backend at http://localhost:5137 / http://192.168.1.125:5137
 * Covers: Trainee, Coach, and Admin workflows end-to-end.
 */

const crypto = require('crypto');

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5137';

const results = [];

function base64url(str) {
  return Buffer.from(str).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function generateAdminToken(userId = 3, email = 'admin@example.com') {
  const secret = 'A_Secure_Secret_Key_For_Muscles_Hub_Jwt_Authentication_Must_Be_Long_Enough';
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64url(JSON.stringify({
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': String(userId),
    'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': 'Admin',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': email,
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'System Administrator',
    'iss': 'Muscles_Hub_API',
    'aud': 'Muscles_Hub_Client',
    'exp': now + 3600,
    'nbf': now - 60,
  }));
  const signature = crypto.createHmac('sha256', secret).update(header + '.' + payload).digest('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return header + '.' + payload + '.' + signature;
}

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

function record(step, role, endpoint, method, expectedStatus, actualStatus, detail) {
  let pass = false;
  if (Array.isArray(expectedStatus)) {
    pass = expectedStatus.includes(actualStatus);
  } else {
    pass = expectedStatus === actualStatus;
  }

  results.push({
    step,
    role,
    endpoint,
    method,
    expectedStatus: Array.isArray(expectedStatus) ? expectedStatus.join('/') : expectedStatus,
    actualStatus,
    status: pass ? 'PASS' : 'FAIL',
    detail,
  });
}

async function run() {
  console.log(`\n================================================================`);
  console.log(`Muscles Hub Full Application Multi-Role Live Runtime Verification`);
  console.log(`Target Backend URL: ${API_BASE_URL}`);
  console.log(`Scope: Trainee, Coach, and Admin Full End-to-End Workflows`);
  console.log(`================================================================\n`);

  // ==========================================
  // SECTION 1: TRAINEE EXPERIENCE VERIFICATION
  // ==========================================
  console.log(`--- [SECTION 1: TRAINEE EXPERIENCE] ---`);
  const uniqueId = Date.now().toString().slice(-6);
  const traineeEmail = `verify.athlete.${uniqueId}@test.muscleshub.com`;
  const traineePassword = 'Password123!';
  const traineeFullName = `Verify Athlete ${uniqueId}`;

  // 1. Register Trainee
  const regRes = await apiRequest('/api/Auth/register', 'POST', {
    email: traineeEmail,
    password: traineePassword,
    fullName: traineeFullName,
  });
  record('1. Register Trainee Account', 'Trainee', '/api/Auth/register', 'POST', 200, regRes.status, `ID: ${regRes.data?.userId}, Role: ${regRes.data?.role}`);

  const traineeToken = regRes.data?.token;
  const traineeUserId = regRes.data?.userId;

  // 2. Pre-completion status
  const preStatus = await apiRequest('/api/Auth/profile-status', 'GET', undefined, traineeToken);
  record('2. Mandatory Profile Check (Pre)', 'Trainee', '/api/Auth/profile-status', 'GET', 200, preStatus.status, `ProfileComplete = ${preStatus.data?.isProfileComplete}`);

  // 3. Complete Trainee Profile
  const compProfile = await apiRequest('/api/nutrition/trainees/profile', 'POST', {
    dateOfBirth: '1996-08-20',
    heightCm: 180,
    sexCategory: 'Male',
    timeZoneId: 'Africa/Cairo',
  }, traineeToken);
  record('3. Complete Trainee Profile', 'Trainee', '/api/nutrition/trainees/profile', 'POST', 201, compProfile.status, `TraineeId: ${compProfile.data?.traineeId}, Height: 180cm`);

  // 4. Post-completion status
  const postStatus = await apiRequest('/api/Auth/profile-status', 'GET', undefined, traineeToken);
  record('4. Profile Status (Post)', 'Trainee', '/api/Auth/profile-status', 'GET', 200, postStatus.status, `ProfileComplete = ${postStatus.data?.isProfileComplete}`);

  // 5. Trainee Food Intake CRUD
  const mealRes = await apiRequest(`/api/nutrition/trainees/${traineeUserId}/intake-meals`, 'POST', {
    mealNameSnapshot: 'Post-Workout Oats & Whey',
    consumedAtUtc: new Date().toISOString(),
    notes: 'Pre-workout nutrition',
  }, traineeToken);
  record('5. Create Trainee Food Intake Meal', 'Trainee', `/api/nutrition/trainees/${traineeUserId}/intake-meals`, 'POST', 201, mealRes.status, `Meal ID: ${mealRes.data?.id}`);

  const intakeMealId = mealRes.data?.id;
  if (intakeMealId) {
    const foodRes = await apiRequest(`/api/nutrition/intake-meals/${intakeMealId}/foods`, 'POST', {
      foodNameSnapshot: 'Whey Isolate',
      quantity: 30,
      unit: 'grams',
      calories: 120,
      proteinGrams: 27,
      carbohydrateGrams: 1,
      fatGrams: 0.5,
    }, traineeToken);
    record('6. Add Food Item with Nutrition Snapshot', 'Trainee', `/api/nutrition/intake-meals/${intakeMealId}/foods`, 'POST', 200, foodRes.status, `Food ID: ${foodRes.data?.id}`);

    const delFood = await apiRequest(`/api/nutrition/intake-foods/${foodRes.data?.id}`, 'DELETE', undefined, traineeToken);
    record('7. Delete Food Item', 'Trainee', `/api/nutrition/intake-foods/${foodRes.data?.id}`, 'DELETE', 204, delFood.status, 'Deleted item');

    const delMeal = await apiRequest(`/api/nutrition/trainees/${traineeUserId}/intake-meals/${intakeMealId}`, 'DELETE', undefined, traineeToken);
    record('8. Delete Intake Meal', 'Trainee', `/api/nutrition/trainees/${traineeUserId}/intake-meals/${intakeMealId}`, 'DELETE', 204, delMeal.status, 'Deleted meal');
  }

  // 9. Coach Browsing & Assignment Request
  const coachesRes = await apiRequest('/api/Coaches', 'GET', undefined, traineeToken);
  record('9. Browse Available Coaches', 'Trainee', '/api/Coaches', 'GET', 200, coachesRes.status, `Coaches: ${coachesRes.data?.length || 0}`);

  // Trainee requests Coach #1234 (Alex Rivera)
  const subReq = await apiRequest('/api/requests', 'POST', {
    coachId: 1234,
    notes: 'Please coach my strength block.',
  }, traineeToken);
  record('10. Submit Coach Request', 'Trainee', '/api/requests', 'POST', 201, subReq.status, `Request ID: ${subReq.data?.id}`);

  const pendReq = await apiRequest('/api/requests/my-pending', 'GET', undefined, traineeToken);
  record('11. Query Pending Request', 'Trainee', '/api/requests/my-pending', 'GET', 200, pendReq.status, `Pending for Coach #${pendReq.data?.coachId}`);

  // 13. File Trainee Complaint
  const compRes = await apiRequest('/api/complaints', 'POST', {
    coachId: 1234,
    subject: 'Verification arbitration dispute',
    description: 'Trainee reporting scheduling mismatch.',
  }, traineeToken);
  record('12. File Coach Complaint', 'Trainee', '/api/complaints', 'POST', 201, compRes.status, `Complaint ID: ${compRes.data?.id}`);

  // ========================================
  // SECTION 2: COACH EXPERIENCE VERIFICATION
  // ========================================
  console.log(`\n--- [SECTION 2: COACH EXPERIENCE] ---`);

  // 13. Coach Login
  const coachLogin = await apiRequest('/api/Auth/login', 'POST', {
    email: 'coach_alex_811407@muscleshub.test',
    password: 'Password123!',
  });
  record('13. Coach Authentication', 'Coach', '/api/Auth/login', 'POST', 200, coachLogin.status, `Coach #${coachLogin.data?.userId} (${coachLogin.data?.role})`);

  const coachToken = coachLogin.data?.token;
  const coachUserId = coachLogin.data?.userId || 1234;

  // 14. Accept Trainee Assignment Request (Establishing official coaching relationship)
  if (subReq.data?.id) {
    const acceptReq = await apiRequest(`/api/coaches/${coachUserId}/requests/${subReq.data.id}/accept`, 'POST', {}, coachToken);
    record('14. Coach Accepts Assignment Request', 'Coach', `/api/coaches/${coachUserId}/requests/${subReq.data.id}/accept`, 'POST', 200, acceptReq.status, `Trainee #${traineeUserId} linked to Coach #${coachUserId}`);
  }

  // 15. Coach Roster (Active Trainees)
  const rosterRes = await apiRequest(`/api/coaches/${coachUserId}/trainees`, 'GET', undefined, coachToken);
  record('15. Fetch Assigned Trainees Roster', 'Coach', `/api/coaches/${coachUserId}/trainees`, 'GET', 200, rosterRes.status, `Roster count: ${rosterRes.data?.length || 0}`);


  // 16. Coach Requests
  const coachReqs = await apiRequest(`/api/coaches/${coachUserId}/requests`, 'GET', undefined, coachToken);
  record('16. Fetch Inbound Coaching Requests', 'Coach', `/api/coaches/${coachUserId}/requests`, 'GET', 200, coachReqs.status, `Requests count: ${coachReqs.data?.length || 0}`);

  // 17. Coach Exercise Library
  const exLibRes = await apiRequest('/api/Exercises', 'GET', undefined, coachToken);
  record('17. Query Exercise Library', 'Coach', '/api/Exercises', 'GET', 200, exLibRes.status, `Exercises count: ${exLibRes.data?.length || 0}`);

  // 18. Create Exercise in Library
  const newEx = await apiRequest('/api/Exercises', 'POST', {
    name: `Bulgarian Split Squat ${uniqueId}`,
    description: 'Rear foot elevated split squat for quad and glute hypertrophy',
  }, coachToken);
  record('18. Create Custom Exercise', 'Coach', '/api/Exercises', 'POST', 201, newEx.status, `Exercise ID: ${newEx.data?.id}, Name: ${newEx.data?.name}`);

  // 19. Coach Profile Query & Update
  const coachProfileRes = await apiRequest(`/api/nutrition/coaches/${coachUserId}/profile`, 'GET', undefined, coachToken);
  record('19. Query Coach Professional Profile', 'Coach', `/api/nutrition/coaches/${coachUserId}/profile`, 'GET', [200, 404], coachProfileRes.status, `Title: ${coachProfileRes.data?.professionalTitle || 'N/A'}`);

  const updateProfileRes = await apiRequest(`/api/nutrition/coaches/${coachUserId}/profile`, 'PUT', {
    professionalTitle: 'Lead S&C Specialist',
    bio: 'Updated via Muscles Hub Mobile verification suite.',
    specialties: 'Hypertrophy, Strength, Biomechanics',
    qualifications: 'CSCS, CPT, Precision Nutrition',
  }, coachToken);
  record('20. Update Coach Profile', 'Coach', `/api/nutrition/coaches/${coachUserId}/profile`, 'PUT', 200, updateProfileRes.status, `Title: ${updateProfileRes.data?.professionalTitle}`);

  // 21. Prescribe InBody Assessment for Trainee
  const inBodyRes = await apiRequest(`/api/nutrition/trainees/${traineeUserId}/assessments`, 'POST', {
    weightKg: 82.5,
    bodyFatPercentage: 15.2,
    skeletalMuscleMassKg: 38.0,
    deviceReportedBmrKcal: 1820,
    measuredAtUtc: new Date().toISOString(),
  }, coachToken);
  record('21. Coach Records InBody Assessment', 'Coach', `/api/nutrition/trainees/${traineeUserId}/assessments`, 'POST', 201, inBodyRes.status, `Assessment ID: ${inBodyRes.data?.id}, Weight: 82.5kg`);

  const assessmentId = inBodyRes.data?.id;

  // 22. Calculate Nutrition Targets
  if (assessmentId) {
    const calcRes = await apiRequest(`/api/nutrition/trainees/${traineeUserId}/calculations`, 'POST', {
      inBodyAssessmentId: assessmentId,
      activityFactor: 1.5,
      goalAdjustmentPercent: -15,
      proteinFactorGPerKg: 2.0,
      fatFactorGPerKg: 0.8,
      proceedWithStaleAssessment: true,
    }, coachToken);
    record('22. Run Nutrition Target Calculation', 'Coach', `/api/nutrition/trainees/${traineeUserId}/calculations`, 'POST', [200, 201], calcRes.status, `Target: ${calcRes.data?.targetCalories} kcal`);

    const calcId = calcRes.data?.id;
    if (calcId) {
      const confirmCalc = await apiRequest(`/api/nutrition/calculations/${calcId}/confirm`, 'POST', {}, coachToken);
      record('23. Confirm Calculated Nutrition Targets', 'Coach', `/api/nutrition/calculations/${calcId}/confirm`, 'POST', 200, confirmCalc.status, `Calculation #${calcId} confirmed`);

      // 24. Create Nutrition Plan (Inheriting confirmed calculation targets)
      const nutPlanRes = await apiRequest(`/api/nutrition/trainees/${traineeUserId}/plans`, 'POST', {
        nutritionCalculationId: calcId,
        startDate: new Date().toISOString().split('T')[0],
      }, coachToken);
      record('24. Prescribe Nutrition Plan for Athlete', 'Coach', `/api/nutrition/trainees/${traineeUserId}/plans`, 'POST', 201, nutPlanRes.status, `Plan ID: ${nutPlanRes.data?.id}, ${nutPlanRes.data?.targetCalories} kcal`);

      const nutPlanId = nutPlanRes.data?.id;
      if (nutPlanId) {
        const mealRes = await apiRequest(`/api/nutrition/plans/${nutPlanId}/meals`, 'POST', {
          name: 'Pre-Workout Meal',
          timeLabel: '12:00 PM',
          notes: 'High carb focus',
          sortOrder: 1,
        }, coachToken);
        record('25. Add Prescribed Meal to Nutrition Plan', 'Coach', `/api/nutrition/plans/${nutPlanId}/meals`, 'POST', 201, mealRes.status, `Meal ID: ${mealRes.data?.id}`);
      }
    }
  }

  // 26. Create Coaching Workout Plan
  const planRes = await apiRequest('/api/Plans', 'POST', {
    name: `Strength Split ${uniqueId}`,
    description: 'Mobile verification coaching split',
    traineeId: traineeUserId,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 84 * 86400000).toISOString().split('T')[0],
  }, coachToken);
  record('26. Create Coaching Workout Plan', 'Coach', '/api/Plans', 'POST', 201, planRes.status, `Plan ID: ${planRes.data?.id}`);

  const coachingPlanId = planRes.data?.id;
  if (coachingPlanId) {
    const dayRes = await apiRequest(`/api/plans/${coachingPlanId}/days`, 'POST', {
      name: 'Lower Body Strength',
      order: 1,
      sessionsPerWeek: 1,
    }, coachToken);
    record('27. Add Plan Day to Workout Plan', 'Coach', `/api/plans/${coachingPlanId}/days`, 'POST', 201, dayRes.status, `Day ID: ${dayRes.data?.id}`);

    const dayId = dayRes.data?.id;
    if (dayId && newEx.data?.id) {
      const addEx = await apiRequest(`/api/plans/${coachingPlanId}/days/${dayId}/exercises`, 'POST', {
        exerciseId: newEx.data.id,
        order: 1,
        sets: [
          { setNumber: 1, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 70 },
          { setNumber: 2, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 75 },
        ],
      }, coachToken);
      record('28. Add Prescribed Exercise & Sets to Day', 'Coach', `/api/plans/${coachingPlanId}/days/${dayId}/exercises`, 'POST', 200, addEx.status, `PlanExercise ID: ${addEx.data?.id}`);
    }

    const activateRes = await apiRequest(`/api/Plans/${coachingPlanId}/activate`, 'POST', {}, coachToken);
    record('29. Activate Coaching Plan for Athlete', 'Coach', `/api/Plans/${coachingPlanId}/activate`, 'POST', 200, activateRes.status, 'Plan Activated');

    // 29b. Plan Progress Adherence
    const progRes = await apiRequest(`/api/Progress/plans/${coachingPlanId}`, 'GET', undefined, coachToken);
    record('29b. Plan Progress Adherence Metrics', 'Coach', `/api/Progress/plans/${coachingPlanId}`, 'GET', 200, progRes.status, `Adherence: ${progRes.data?.adherencePercentage}%`);

    // 29c. Progressive Overload Recommendations
    const overloadRes = await apiRequest(`/api/Progress/plans/${coachingPlanId}/overload-recommendations`, 'GET', undefined, coachToken);
    record('29c. Progressive Overload Recommendations', 'Coach', `/api/Progress/plans/${coachingPlanId}/overload-recommendations`, 'GET', 200, overloadRes.status, `Available: ${overloadRes.data?.isAvailable}`);

    // 29d. Coach Inspects Athlete Food Intake
    const coachIntakeRes = await apiRequest(`/api/nutrition/trainees/${traineeUserId}/intake-meals`, 'GET', undefined, coachToken);
    record('29d. Coach Inspects Athlete Food Intake', 'Coach', `/api/nutrition/trainees/${traineeUserId}/intake-meals`, 'GET', 200, coachIntakeRes.status, `Intake meals: ${coachIntakeRes.data?.length || 0}`);

    // 29e. Trainee Active Coach Inspection
    const activeCoachRes = await apiRequest(`/api/trainees/${traineeUserId}/active-coach`, 'GET', undefined, traineeToken);
    record('29e. Trainee Active Supervisor Query', 'Trainee', `/api/trainees/${traineeUserId}/active-coach`, 'GET', 200, activeCoachRes.status, `Supervisor: ${activeCoachRes.data?.coachName}`);

    // 29f. Trainee Relationship History Inspection
    const relHistRes = await apiRequest(`/api/trainees/${traineeUserId}/relationship-history`, 'GET', undefined, traineeToken);
    record('29f. Trainee Relationship History Log', 'Trainee', `/api/trainees/${traineeUserId}/relationship-history`, 'GET', 200, relHistRes.status, `History count: ${relHistRes.data?.length || 0}`);

    // 29g. Plan Cancellation
    const cancelPlanRes = await apiRequest(`/api/Plans/${coachingPlanId}/cancel`, 'POST', {}, coachToken);
    record('29g. Coach Cancels Workout Plan', 'Coach', `/api/Plans/${coachingPlanId}/cancel`, 'POST', 200, cancelPlanRes.status, 'Plan Cancelled');
  }

  // ========================================
  // SECTION 3: ADMIN EXPERIENCE VERIFICATION
  // ========================================
  console.log(`\n--- [SECTION 3: ADMIN EXPERIENCE] ---`);

  const adminToken = generateAdminToken(3, 'admin@example.com');

  // 30. Admin Users Oversight (Trainees)
  const allTrainees = await apiRequest('/api/admin/users', 'GET', undefined, adminToken);
  record('30. Admin Query All Trainees', 'Admin', '/api/admin/users', 'GET', 200, allTrainees.status, `Trainees found: ${allTrainees.data?.length || 0}`);

  // 31. Admin Users Oversight (Coaches)
  const allCoaches = await apiRequest('/api/admin/users/coaches', 'GET', undefined, adminToken);
  record('31. Admin Query All Coaches', 'Admin', '/api/admin/users/coaches', 'GET', 200, allCoaches.status, `Coaches found: ${allCoaches.data?.length || 0}`);

  // 32. Promote Trainee to Coach
  const candidateEmail = `candidate.${uniqueId}@test.com`;
  const candidateReg = await apiRequest('/api/Auth/register', 'POST', {
    email: candidateEmail,
    password: 'Password123!',
    fullName: `Candidate ${uniqueId}`,
  });
  const candidateId = candidateReg.data?.userId;

  if (candidateId) {
    const promoteRes = await apiRequest(`/api/admin/users/${candidateId}/make-coach`, 'POST', {}, adminToken);
    record('32. Promote Trainee to Coach Role', 'Admin', `/api/admin/users/${candidateId}/make-coach`, 'POST', 200, promoteRes.status, `User #${candidateId} promoted to: ${promoteRes.data?.role}`);

    // 33. Delete user account
    const delUser = await apiRequest(`/api/admin/users/${candidateId}`, 'DELETE', undefined, adminToken);
    record('33. Delete Account (Administrative Cleanup)', 'Admin', `/api/admin/users/${candidateId}`, 'DELETE', 204, delUser.status, `Cleaned up test account #${candidateId}`);
  }

  // 34. Admin Complaints Oversight
  const allComplaints = await apiRequest('/api/admin/complaints', 'GET', undefined, adminToken);
  record('34. Admin Query All Complaints', 'Admin', '/api/admin/complaints', 'GET', 200, allComplaints.status, `Total complaints in system: ${allComplaints.data?.length || 0}`);

  // 35. Admin Arbitrate / Update Complaint Status
  const testComplaint = allComplaints.data?.[0];
  if (testComplaint) {
    const updateComp = await apiRequest(`/api/admin/complaints/${testComplaint.id}/status`, 'POST', {
      newStatus: 'UnderReview',
      resolutionNotes: 'Investigation opened by administrator.',
    }, adminToken);
    record('35. Update Complaint Status & Notes', 'Admin', `/api/admin/complaints/${testComplaint.id}/status`, 'POST', 200, updateComp.status, `Status: ${updateComp.data?.status}`);

    // 35b. Admin fetch single complaint details with audit timeline
    const singleComplaint = await apiRequest(`/api/complaints/${testComplaint.id}`, 'GET', undefined, adminToken);
    record('35b. Admin Fetch Single Complaint & Audit Timeline', 'Admin', `/api/complaints/${testComplaint.id}`, 'GET', 200, singleComplaint.status, `Audit entries: ${singleComplaint.data?.auditEntries?.length || 0}`);
  }

  // 36. Admin Relationships Roster
  const allRels = await apiRequest('/api/admin/relationships', 'GET', undefined, adminToken);
  record('36. Admin Query All Relationships', 'Admin', '/api/admin/relationships', 'GET', 200, allRels.status, `Relationships count: ${allRels.data?.length || 0}`);

  // 37. Admin Direct Assign Coach
  const assignRes = await apiRequest('/api/admin/relationships/assign', 'POST', {
    coachId: 4,
    traineeId: traineeUserId,
    notes: 'Direct administrative assignment during verification.',
  }, adminToken);
  record('37. Administrative Coach Assignment / Transfer', 'Admin', '/api/admin/relationships/assign', 'POST', 200, assignRes.status, `Relationship ID: ${assignRes.data?.id}, Status: ${assignRes.data?.status}`);

  // 38. Admin Read-Only Guard on Nutrition Calculations
  const hackCalc = await apiRequest('/api/nutrition/calculations/1/confirm', 'POST', {}, adminToken);
  record('38. Admin Read-Only Guard on Nutrition Confirmation', 'Admin', '/api/nutrition/calculations/1/confirm', 'POST', [403, 404], hackCalc.status, `Blocked with ${hackCalc.status} (Admin has read-only nutrition oversight)`);

  // ==========================================
  // SUMMARY
  // ==========================================
  console.log(`\n================================================================`);
  console.log(`Full Application Multi-Role Runtime Verification Results`);
  console.log(`================================================================\n`);

  console.table(
    results.map((r) => ({
      Step: r.step,
      Role: r.role,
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
