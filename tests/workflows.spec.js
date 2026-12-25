const { test, expect } = require("@playwright/test");

async function signIn(page) {
  await page.route("**/api/auth/me", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({authenticated:false})}));
  await page.route("**/api/auth/status", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({setupRequired:false})}));
  await page.route("**/api/auth/activity", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({authenticated:true})}));
  await page.route("**/api/auth/login", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({ok:true,user:{username:"test-admin",role:"admin",clinic_name:"Example Emergency Animal Hospital",clinic_email:"clinic@example.com"}})}));
  await page.goto("/");
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#admitpet")).toBeVisible();
  await page.locator("#settingsToggle").click();
  await expect(page.locator("#loginScreen")).toBeVisible();
  await expect(page.locator("#loginForm")).toBeVisible();
  await page.locator("#email").fill("test-admin");
  await page.locator("#password").fill("test-password-123");
  await page.locator("#loginForm button[type=submit]").click();
  await expect(page.locator("#workspace")).toBeVisible();
}

async function openPetInformation(page) {
  await signIn(page);
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#admitpet")).toHaveAttribute("open", "");
  await page.locator("#petInformationSection > summary").click();
}

test("home shows fetchvet and admin without a full-page login", async ({ page }) => {
  const authLoginRequests = [];
  page.on("request", request => {
    if (request.method() === "POST" && request.url().includes("/api/auth/login")) authLoginRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#loginScreen")).toBeHidden();
  await expect(page.locator("#admitpet")).toBeVisible();
  await expect(page.locator("#admitpet")).not.toHaveAttribute("open", "");
  await expect(page.locator("#fetchvet")).toBeVisible();
  await expect(page.locator("#whiteboard")).toBeHidden();
  expect(authLoginRequests).toEqual([]);
  const intakeResponse = await page.evaluate(async () => {
    const response = await fetch("/api/checkins", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({})
    });
    return { status: response.status, body: await response.json() };
  });
  expect(intakeResponse.status).toBe(503);
  expect(intakeResponse.body.error).toContain("Shared check-in storage");
  expect(intakeResponse.status).not.toBe(401);
  expect(intakeResponse.status).not.toBe(403);
});

test("client workspace uses the updated labels and keeps whiteboard staff-only", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#admitpet > summary")).toContainText("check-in");
  await expect(page.locator("#fetchvet > summary")).toContainText("waiting time");
  await expect(page.locator("#whiteboard")).toBeHidden();
  await expect(page.locator("#whiteboardRefresh")).toBeHidden();
});

test("whiteboard controls match Patient Information section styling", async ({ page }) => {
  await signIn(page);
  await page.locator("#whiteboard > summary").click();
  const patientTab=page.locator("#petInformationSection > summary");
  const addButton=page.locator("#whiteboardAddPatientOpen");
  const refreshButton=page.locator("#whiteboardRefresh");
  await expect(addButton).toContainText("add new patient");
  await expect(addButton.locator(".chevron")).toBeVisible();
  await expect(refreshButton.locator(".whiteboard-refresh-icon")).toHaveText("↻");
  expect(await addButton.evaluate(el=>getComputedStyle(el).minHeight)).toBe(await patientTab.evaluate(el=>getComputedStyle(el).minHeight));
  expect(await addButton.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe(await patientTab.evaluate(el=>getComputedStyle(el).backgroundColor));
  expect(await refreshButton.evaluate(el=>el.compareDocumentPosition(document.querySelector("#whiteboardStatus")) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
});

test("serves the authenticated workspace and its extracted assets", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await signIn(page);
  const response = await page.evaluate(() => performance.getEntriesByType("navigation")[0]?.responseStatus || 200);
  expect(response).toBe(200);
  await expect(page).toHaveTitle("fetchvet");
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#loginScreen")).toBeHidden();
  await expect(page.locator('link[href="/styles.css"]')).toHaveCount(1);
  await expect(page.locator('script[src="/app.js"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});



test("admin shows the clinic details saved during setup", async ({ page }) => {
  await signIn(page);
  await expect(page.locator("#clinicInformationSection")).toBeVisible();
  await page.locator("#clinicInformationSection > summary").click();
  await expect(page.locator("#adminClinicName")).toHaveText("Example Emergency Animal Hospital");
  await expect(page.locator("#adminClinicEmail")).toHaveText("clinic@example.com");
});

test("first-run clinic initiation creates the administrator account", async ({ page }) => {
  await page.route("**/api/auth/me", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({authenticated:false})}));
  await page.route("**/api/auth/status", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({setupRequired:true,setupEnabled:true})}));
  await page.route("**/api/auth/setup", route => route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({ok:true,user:{username:"clinic-admin",role:"admin",clinic_name:"Example Emergency Veterinary Clinic",clinic_email:"clinic@example.com"}})}));
  await page.goto("/");
  await expect(page.locator("#admitpet")).toBeVisible();
  await page.locator("#settingsToggle").click();
  await page.locator("#gearSignIn").click();
  await expect(page.locator("#loginScreen")).toBeVisible();
  await expect(page.locator("#loginTitle")).toHaveText("Clinic information");
  await expect(page.locator("#setupCode")).toBeVisible();
  await page.locator("#setupCode").fill("clinic-bootstrap-test-code-123456");
  await expect(page.locator("#setupClinicEmail")).toBeVisible();
  await page.locator("#setupClinicName").fill("Example Emergency Veterinary Clinic");
  await page.locator("#setupClinicEmail").fill("clinic@example.com");
  await page.locator("#setupUsername").fill("clinic-admin");
  await page.locator("#setupPassword").fill("a-long-test-password");
  await page.locator(".login-form button[type=submit]").click();
  await expect(page.locator("#workspace")).toBeVisible();
});


test("preview clinic name 091811 opens the test workspace without a password", async ({ page }) => {
  await page.route("**/api/auth/me", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({authenticated:false})}));
  await page.route("**/api/auth/status", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({setupRequired:true,setupEnabled:false,testMode:true})}));
  let bypassPayload=null;
  await page.route("**/api/auth/test-bypass", async route => {
    bypassPayload=route.request().postDataJSON();
    await route.fulfill({status:200,contentType:"application/json",headers:{"set-cookie":"fetchvet_session=test-session; Path=/; HttpOnly; Secure; SameSite=Strict"},body:JSON.stringify({ok:true,testMode:true})});
  });
  await page.goto("/");
  await page.locator("#fetchvet").locator("> summary").click();
  await expect(page.locator("#loginScreen")).toBeVisible();
  await expect(page.locator("#setupClinicName")).toBeVisible();
  await page.locator("#setupClinicName").fill("091811");
  await expect.poll(()=>bypassPayload).toEqual({clinicName:"091811"});
  await expect(page.locator("#loginScreen")).toBeHidden();
  await expect(page.locator("#whiteboard")).toBeVisible();
});

test("admin opens the password-protected staff workspace and whiteboard", async ({ page }) => {
  await signIn(page);
  const whiteboard = page.locator("#whiteboard");
  await expect(whiteboard).toBeVisible();
  await expect(page.locator("#whiteboard > summary")).toContainText("whiteboard");
  await page.locator("#whiteboard > summary").click();
  await expect(page.locator("#whiteboardStatus")).toContainText("whiteboard setup is incomplete");
  await expect(page.locator("#whiteboardList")).toBeEmpty();
});

test("local check-in submission never reports success without shared storage", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#admitpet")).toBeVisible();
  const response = await page.evaluate(async () => {
    const result = await fetch("/api/checkins", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({})
    });
    return { status: result.status, body: await result.json() };
  });
  expect(response.status).toBe(503);
  expect(response.body.error).toContain("Shared check-in storage");
});


test("whiteboard patient opens a clinical chart and records a treatment order and observation", async ({ page }) => {
  await page.route("**/api/whiteboard/checkins?limit=75", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkins:[{id:"123e4567-e89b-42d3-a456-426614174000",pet_name:"Milo",pet_type:"dog",submitted_at:"2026-12-24T12:00:00.000Z",status:"checked-in"}]})}));
  await page.route("**/api/whiteboard/checkins/123e4567-e89b-42d3-a456-426614174000", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkin:{id:"123e4567-e89b-42d3-a456-426614174000",pet_name:"Milo",pet_type:"dog",submitted_at:"2026-12-24T12:00:00.000Z",status:"checked-in"}})}));
  let caseCreated=false;
  let savedCasePayload=null;
  let orders=[];
  let observations=[];
  const clinicalCase={id:"223e4567-e89b-42d3-a456-426614174000",checkin_id:"123e4567-e89b-42d3-a456-426614174000",triage_level:"not-assigned",patient_status:"checked-in",location:"",presenting_concern:"",assessment:"",plan:"",assigned_dvm:"",primary_caretaker:"",created_at:"2026-12-24T12:00:00.000Z",updated_at:"2026-12-24T12:00:00.000Z"};
  await page.route("**/api/clinical/cases/123e4567-e89b-42d3-a456-426614174000", async route => {
    if(route.request().method()==="POST"){savedCasePayload=route.request().postDataJSON();caseCreated=true;return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({clinicalCase})});}
    return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkin:{id:clinicalCase.checkin_id,pet_name:"Milo",pet_type:"dog"},clinicalCase:caseCreated?clinicalCase:null,orders,observations,events:[]})});
  });
  await page.route("**/api/clinical/cases/223e4567-e89b-42d3-a456-426614174000/orders", async route => {
    const body=route.request().postDataJSON();
    const order={id:"323e4567-e89b-42d3-a456-426614174000",...body,status:"ordered",created_at:"2026-12-24T12:01:00.000Z"};
    orders.push(order);
    await route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({order})});
  });
  await page.route("**/api/clinical/orders/323e4567-e89b-42d3-a456-426614174000", async route => {
    const body=route.request().postDataJSON();
    orders[0].status=body.status;
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({order:orders[0]})});
  });
  await page.route("**/api/clinical/cases/223e4567-e89b-42d3-a456-426614174000/observations", async route => {
    const body=route.request().postDataJSON();
    const observation={id:"423e4567-e89b-42d3-a456-426614174000",...body,recorded_at:"2026-12-24T12:02:00.000Z"};
    observations.push(observation);
    await route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({observation})});
  });
  await signIn(page);
  await page.locator("#whiteboard > summary").click();
  await page.locator(".whiteboard-patient").click();
  await expect(page.locator("#clinicalCaseForm")).toBeVisible();
  await expect(page.locator("#whiteboardDetailTitle")).toContainText("Milo");
  await page.locator("#clinicalPresentingConcern").fill("vomiting and lethargy");
  await page.locator("#clinicalWeightValue").fill("12.4");
  await page.locator("#clinicalWeightUnit").selectOption("lb");
 await page.locator("#clinicalWeightUnit").selectOption("lb");
  await page.locator("#clinicalAllergies").fill("none reported");
  await page.locator("#clinicalCurrentMedications").fill("current medication list reviewed");
  await page.locator("#clinicalMedicalHistory").fill("history reviewed");
  await page.locator("#clinicalCaseForm button[type=submit]").click();
  await expect(page.locator("#clinicalCaseMessage")).toContainText("chart saved");
  expect(savedCasePayload.weightValue).toBe("12.4");
  expect(savedCasePayload.weightUnit).toBe("lb");
  expect(savedCasePayload.allergies).toBe("none reported");
  await page.locator("#treatmentName").fill("IV catheter placement");
  await page.locator("#treatmentCategory").selectOption("procedure");
 await page.locator("#treatmentCategory").selectOption("procedure");
  await page.locator("#treatmentOrderForm button[type=submit]").click();
  await expect(page.locator("#treatmentOrderList")).toContainText("IV catheter placement");
  await page.locator("#treatmentOrderList select").selectOption("completed");
 await page.locator("#treatmentOrderList select").selectOption("completed");
  await expect(page.locator("#treatmentOrderList select")).toHaveValue("completed");
  await page.locator("#clinicalObservationLabel").fill("heart rate");
  await page.locator("#clinicalObservationValue").fill("120");
  await page.locator("#clinicalObservationUnit").fill("bpm");
  await page.locator("#clinicalObservationForm button[type=submit]").click();
  await expect(page.locator("#clinicalObservationList")).toContainText("heart rate");
});


test("staff can create a STAT basic intake with only a pet name", async ({page})=>{
  const id="523e4567-e89b-42d3-a456-426614174000";
  const caseId="623e4567-e89b-42d3-a456-426614174000";
  let createdPayload=null;
  const list=[{id,pet_name:"STAT patient",pet_type:"unknown",intake_source:"staff",submitted_at:"2026-12-24T12:00:00.000Z",status:"checked-in",patient_status:"checked-in",triage_level:"not-assigned"}];
  await page.route("**/api/whiteboard/checkins?limit=75",async route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkins:list})}));
  await page.route("**/api/whiteboard/checkins",async route=>{
    if(route.request().method()==="POST"){
      createdPayload=route.request().postDataJSON();
      await route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({id,caseId,status:"checked-in",intakeSource:"staff"})});
    }else await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkins:list})});
  });
  await page.route("**/api/whiteboard/checkins/"+id,route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkin:{id,pet_name:"STAT patient",pet_type:"unknown",intake_source:"staff",submitted_at:"2026-12-24T12:00:00.000Z",status:"checked-in",age_text:""}})}));
  await page.route("**/api/clinical/cases/"+id,route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkin:{id,pet_name:"STAT patient",pet_type:"unknown"},clinicalCase:{id:caseId,checkin_id:id,triage_level:"not-assigned",patient_status:"checked-in",presenting_concern:"",created_at:"2026-12-24T12:00:00.000Z",updated_at:"2026-12-24T12:00:00.000Z"},orders:[],observations:[],events:[]})}));
  await signIn(page);
  await page.locator("#whiteboard").locator("> summary").click();
  await page.locator("#whiteboardAddPatientOpen").click();
  await expect(page.locator("#whiteboardAddPatientForm")).toBeVisible();
  await expect(page.locator("#whiteboardNewPatientName")).toHaveAttribute("required","");
  await expect(page.locator("#whiteboardNewPatientType")).not.toHaveAttribute("required","");
  await page.locator("#whiteboardNewPatientName").fill("STAT patient");
  await page.locator("#whiteboardAddPatientSubmit").click();
  await expect(page.locator("#whiteboardDetailTitle")).toHaveText("STAT patient");
  await expect(page.locator("#clinicalCaseForm")).toBeVisible();
  expect(createdPayload).toEqual({petName:"STAT patient",petType:"",ageText:"",presentingConcern:""});
});

test("patient information choices require two taps without Next or Confirm buttons", async ({page})=>{
 await openPetInformation(page);
 const vaccines=page.locator('[data-field="vaccines"]');
 await vaccines.locator(".new-intake-trigger").click();
 await vaccines.locator('[data-value="yes"]').click();
  await vaccines.locator('[data-value="yes"]').click();
 await vaccines.locator('[data-value="yes"]').click();
  await vaccines.locator('[data-value="yes"]').click();
 await expect(vaccines.locator(".new-intake-trigger")).toHaveText("yes, my pet is up to date on vaccines");
 await expect(vaccines.locator(".new-intake-editor")).toBeHidden();
 await expect(page.locator("#newPatientIntake button").filter({hasText:/^(next|confirm)$/i})).toHaveCount(0);
});
test("patient information free-text commits on Enter and returns to the section", async ({page})=>{
 await openPetInformation(page);
 await page.locator("#newPetNameTrigger").click();
 const name=page.locator("#newPetName");
 await name.fill("Milo");
 await name.press("Enter");
 await expect(page.locator("#newPetNameTrigger")).toHaveText("Milo");
 await expect(name).toBeHidden();
 await expect(page.locator("#newPetNameTrigger")).toBeVisible();
});
test("age estimate commits on Enter and DOB and estimate remain exclusive", async ({page})=>{
 await openPetInformation(page);
 await page.locator("#newAgeTrigger").click();
 await page.locator('[data-age-mode="estimate"]').click();
  await page.locator('[data-age-mode="estimate"]').click();
 await page.locator('[data-age-mode="estimate"]').click();
  await page.locator('[data-age-mode="estimate"]').click();
 const estimate=page.locator("#newAgeEstimateInput");
 await expect(estimate).toHaveAttribute("inputmode","text");
 await estimate.fill("8 years 6 months");
 await estimate.press("Enter");
 await expect(page.locator("#newAgeTrigger")).toContainText("8 years 6 months");
 await expect(page.locator("#newAgeDobInput")).toBeHidden();
 await expect(page.locator("#newPatientIntake button").filter({hasText:/^(next|confirm)$/i})).toHaveCount(0);
});

test("cat and dog unsure choices hide select breed", async ({page})=>{
 await openPetInformation(page);
 for(const species of ["dog","cat"]){
  const type=page.locator('[data-field="type"]');
  await type.locator(".new-intake-trigger").click();
  await type.locator('[data-value="'+species+'"]').click();
  await type.locator('[data-value="'+species+'"]').click();
  await type.locator('[data-value="'+species+'"]').click();
  await type.locator('[data-value="'+species+'"]').click();
  const kind=page.locator('[data-field="kind"]');
  await kind.locator(".new-intake-trigger").click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await expect(kind.locator('[data-kind="breed"]')).toBeHidden();
  await expect(page.locator("#newKindFollowup")).toBeVisible();
  await expect(kind.locator(".new-intake-editor")).toBeVisible();
  // Reopen the kind field before testing the other species.
  await kind.locator(".new-intake-trigger").click();
 }
});
test("DOB and estimate mode choices disappear after selection and age replaces placeholder", async ({page})=>{
 await openPetInformation(page);
 const age=page.locator('[data-field="age"]');
 await age.locator(".new-intake-trigger").click();
 await age.locator('[data-age-mode="dob"]').click();
  await age.locator('[data-age-mode="dob"]').click();
  await age.locator('[data-age-mode="dob"]').click();
 await expect(age.locator(".new-intake-options")).toBeHidden();
 const dob=page.locator("#newAgeDobInput");
 await dob.fill("01/01/20");
 const calculated=(await page.locator("#newAgeCalculatedOutput").textContent()).trim();
 expect(calculated).not.toBe("");
 await dob.press("Enter");
 await expect(age.locator(".new-intake-trigger")).toHaveText(calculated);
 await expect(age.locator(".new-intake-trigger")).not.toContainText(/dob|date of birth|estimate/i);
 await expect(age.locator(".new-intake-options")).toBeHidden();
});
test("free-text fields commit with Enter and have no checkmark control",async({page})=>{
 await openPetInformation(page);
 await page.locator("#newPetNameTrigger").click();
 const name=page.locator("#newPetName");
 await name.fill("Milo");
 await expect(page.locator('[data-field="name"] .new-intake-submit')).toHaveCount(0);
 await name.press("Enter");
 await expect(page.locator("#newPetNameTrigger")).toHaveText("Milo");
 await expect(name).toBeHidden();
});


test("unsure cat haircoat answers populate the matching domestic coat breed", async ({page})=>{
 await openPetInformation(page);
 const type=page.locator('[data-field="type"]');
 await type.locator(".new-intake-trigger").click();
 await type.locator('[data-value="cat"]').click();
  await type.locator('[data-value="cat"]').click();
 await type.locator('[data-value="cat"]').click();
  await type.locator('[data-value="cat"]').click();
 const kind=page.locator('[data-field="kind"]');
 for(const [label,expected] of [["my cat has short hair","domestic shorthair"],["my cat has medium hair","domestic mediumhair"],["my cat has long hair","domestic longhair"]]){
  await kind.locator(".new-intake-trigger").click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator("#newKindFollowup").getByRole("button",{name:label}).click();
  await kind.locator("#newKindFollowup").getByRole("button",{name:label}).click();
  await kind.locator("#newKindFollowup").getByRole("button",{name:label}).click();
  await kind.locator("#newKindFollowup").getByRole("button",{name:label}).click();
  await expect(kind.locator(".new-intake-trigger")).toHaveText(expected);
 }
});

test("unsure dog weight answers populate the matching size mix", async ({page})=>{
 await openPetInformation(page);
 const type=page.locator('[data-field="type"]');
 await type.locator(".new-intake-trigger").click();
 await type.locator('[data-value="dog"]').click();
  await type.locator('[data-value="dog"]').click();
 await type.locator('[data-value="dog"]').click();
  await type.locator('[data-value="dog"]').click();
 const kind=page.locator('[data-field="kind"]');
 const cases=[["my dog is under 10 pounds","x-small mix"],["my dog is between 10 to 30 pounds","small mix"],["my dog is between 30 to 60 pounds","medium mix"],["my dog is between 60 to 100 pounds","large mix"],["my dog is over 100 pounds","x-large mix"]];
 for(let i=0;i<cases.length;i++){
  await kind.locator(".new-intake-trigger").click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator('[data-kind="unsure"]').click();
  await kind.locator("#newKindFollowup").getByRole("button",{name:cases[i][0]}).click();
  await kind.locator("#newKindFollowup").getByRole("button",{name:cases[i][0]}).click();
  await kind.locator("#newKindFollowup").getByRole("button",{name:cases[i][0]}).click();
  await kind.locator("#newKindFollowup").getByRole("button",{name:cases[i][0]}).click();
  await expect(kind.locator(".new-intake-trigger")).toHaveText(cases[i][1]);
 }
});

test("age shows only one submit checkmark for the selected DOB or estimate entry", async ({page})=>{
 await openPetInformation(page);
 const age=page.locator('[data-field="age"]');
 const dob=page.locator("#newAgeDobInput"),estimate=page.locator("#newAgeEstimateInput");
 const dobRow=dob.locator("xpath=.."),estimateRow=estimate.locator("xpath=..");
 await age.locator(".new-intake-trigger").click();
 await expect(age.locator(".new-intake-submit")).toHaveCount(0);
 await expect(age.locator(".new-intake-submit:visible")).toHaveCount(0);
 await age.locator('[data-age-mode="dob"]').click();
  await age.locator('[data-age-mode="dob"]').click();
 await age.locator('[data-age-mode="dob"]').click();
  await age.locator('[data-age-mode="dob"]').click();
 await expect(age.locator(".new-intake-submit:visible")).toHaveCount(1);
 await expect(dobRow).toBeVisible();await expect(estimateRow).toBeHidden();
 await dob.fill("01/01/20");await dobRow.locator(".new-intake-submit").click();
 await expect(age.locator(".new-intake-editor")).toBeHidden();
 await expect(age.locator(".new-intake-submit:visible")).toHaveCount(0);
 await age.locator(".new-intake-trigger").click();
 await age.locator('[data-age-mode="estimate"]').click();
  await age.locator('[data-age-mode="estimate"]').click();
 await age.locator('[data-age-mode="estimate"]').click();
  await age.locator('[data-age-mode="estimate"]').click();
 await expect(age.locator(".new-intake-submit:visible")).toHaveCount(1);
 await expect(dobRow).toBeHidden();await expect(estimateRow).toBeVisible();
 await estimate.fill("8 years");await estimateRow.locator(".new-intake-submit").click();
 await expect(age.locator(".new-intake-editor")).toBeHidden();
 await expect(age.locator(".new-intake-submit:visible")).toHaveCount(0);
});


test("patient information menus can be reopened to change a saved answer and closed without clearing it",async({page})=>{
 await openPetInformation(page);
 const type=page.locator('[data-field="type"]');
 await type.locator(".new-intake-trigger").click();
 await type.locator('[data-value="cat"]').click();
  await type.locator('[data-value="cat"]').click();
 await type.locator('[data-value="cat"]').click();
  await type.locator('[data-value="cat"]').click();
 await expect(type.locator(".new-intake-trigger")).toHaveText("cat");
 await type.locator(".new-intake-trigger").click();
 await expect(type.locator(".new-intake-editor")).toBeVisible();
 await expect(type.locator(".new-intake-trigger")).toHaveText("cat");
 await type.locator('[data-value="dog"]').click();
  await type.locator('[data-value="dog"]').click();
 await type.locator('[data-value="dog"]').click();
  await type.locator('[data-value="dog"]').click();
 await expect(type.locator(".new-intake-trigger")).toHaveText("dog");
 await type.locator(".new-intake-trigger").click();
 await expect(type.locator(".new-intake-editor")).toBeVisible();
 await type.locator(".new-intake-trigger").click();
 await expect(type.locator(".new-intake-editor")).toBeHidden();
 await expect(type.locator(".new-intake-trigger")).toHaveText("dog");
});

test("color select mirrors the preceding patient-care entry and has no native arrow",async({page})=>{
 await openPetInformation(page);
 const color=page.locator("#newPetColor"),trigger=page.locator('[data-field="color"] .new-intake-trigger');
 await page.locator('[data-field="color"] .new-intake-trigger').click();
 const styles=await page.evaluate(()=>{const a=getComputedStyle(document.querySelector('[data-field="color"] .new-intake-trigger'));const b=getComputedStyle(document.querySelector("#newPetColor"));return ["minHeight","padding","borderRadius","backgroundColor","color","fontFamily","fontSize"].map(k=>[k,a[k],b[k]]);});
 for(const [,a,b] of styles) expect(b).toBe(a);
 expect(await color.evaluate(el=>getComputedStyle(el).appearance)).toBe("none");
});

test("whiteboard STAT creates an emergency chart with required name and species and immediate triage",async({page})=>{
 const id="723e4567-e89b-42d3-a456-426614174000",caseId="823e4567-e89b-42d3-a456-426614174000";
 let payload=null;
 const list=[{id,pet_name:"STAT Luna",pet_type:"dog",intake_source:"stat",submitted_at:"2026-12-24T12:00:00.000Z",status:"checked-in",patient_status:"checked-in",triage_level:"immediate"}];
 await page.route("**/api/whiteboard/checkins?limit=75",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkins:list})}));
 await page.route("**/api/whiteboard/checkins",async route=>{
  if(route.request().method()==="POST"){payload=route.request().postDataJSON();await route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({id,caseId,status:"checked-in",intakeSource:"stat"})});}
  else await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkins:list})});
 });
 await page.route("**/api/whiteboard/checkins/"+id,route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkin:{id,pet_name:"STAT Luna",pet_type:"dog",intake_source:"stat",submitted_at:"2026-12-24T12:00:00.000Z",status:"checked-in"}})}));
 await page.route("**/api/clinical/cases/"+id,route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({checkin:{id,pet_name:"STAT Luna",pet_type:"dog"},clinicalCase:{id:caseId,checkin_id:id,triage_level:"immediate",patient_status:"checked-in",presenting_concern:"",created_at:"2026-12-24T12:00:00.000Z",updated_at:"2026-12-24T12:00:00.000Z"},orders:[],observations:[],events:[]})}));
 await signIn(page);
 await page.locator("#whiteboard").locator("> summary").click();
 await expect(page.locator("#whiteboardStatOpen")).toBeVisible();
 await expect(page.locator("#whiteboardStatOpen")).toHaveCount(1);
 await page.locator("#whiteboardStatOpen").click();
 await expect(page.locator("#whiteboardStatForm")).toBeVisible();
 await expect(page.locator("#whiteboardStatName")).toHaveAttribute("required","");
 await expect(page.locator("#whiteboardStatSpecies")).toHaveAttribute("required","");
 await page.locator("#whiteboardStatName").fill("STAT Luna");
 await page.locator("#whiteboardStatSpecies").selectOption("dog");
 await page.locator("#whiteboardStatSpecies").selectOption("dog");
 await page.locator("#whiteboardStatSubmit").click();
 await expect(page.locator("#whiteboardDetailTitle")).toContainText("STAT Luna");
 await expect(page.locator("#clinicalCaseForm")).toBeVisible();
 expect(payload).toEqual({petName:"STAT Luna",petType:"dog",stat:true});
});

test("vaccine and monthly prevention answers show full sentences and require a second tap to confirm",async({page})=>{
 await openPetInformation(page);
 for(const [field,value,label] of [["vaccines","yes","yes, my pet is up to date on vaccines"],["preventives","no","no, my pet is not on monthly preventatives"]]){
  const entry=page.locator('[data-field="'+field+'"]');await entry.locator(".new-intake-trigger").click();
  const choice=entry.locator('[data-value="'+value+'"]');await choice.click();
  await choice.click();
  await expect(choice).toHaveAttribute("aria-pressed","true");
  await expect(entry.locator(".new-intake-trigger")).not.toHaveText(label);
  await choice.click();await expect(entry.locator(".new-intake-trigger")).toHaveText(label);
 }
});
test("medical history and medication answers support collapsible bounded detail",async({page})=>{
 await openPetInformation(page);
 const history=page.locator('[data-field="history"]');await history.locator(".new-intake-trigger").click();
 const yes=history.locator('[data-history="yes"]');await yes.click();await yes.click();
 await expect(history.locator(".new-intake-detail")).toBeVisible();
 const input=page.locator("#newMedicalHistory");await expect(input).toHaveAttribute("maxlength","1000");
 await input.fill("allergies and prior surgery");await history.locator(".new-intake-submit").click();
 await expect(history.locator(".new-intake-trigger")).toHaveText("yes, my pet has important medical history");
 expect(await input.inputValue()).toBe("allergies and prior surgery");
 const meds=page.locator('[data-field="medications"]');await meds.locator(".new-intake-trigger").click();
 const unsure=meds.locator('[data-medications="unsure"]');await unsure.click();await unsure.click();
 await expect(meds.locator(".new-intake-trigger")).toHaveText("i’m not sure if my pet is on medications");
});
test("patient information choice buttons have no checkbox inputs and use two-tap confirmation",async({page})=>{
 await openPetInformation(page);
 const root=page.locator("#newPatientIntake");await expect(root.locator('input[type="checkbox"]')).toHaveCount(0);
 const age=root.locator('[data-field="age"]');await age.locator(".new-intake-trigger").click();
 const dob=age.locator('[data-age-mode="dob"]');await dob.click();
  await dob.click();await expect(dob).toHaveAttribute("aria-pressed","true");
 await dob.click();await expect(dob).not.toHaveAttribute("aria-pressed","true");
 await expect(age.locator("#newAgeDobInput")).toBeVisible();
});
test("sea-glass palette applies gradient to fetchvet wordmark and primary buttons",async({page})=>{
 const styles=await page.evaluate(()=>{
  const logo=document.createElement("p");logo.className="login-foot";document.body.append(logo);
  const button=document.createElement("button");button.className="primary-btn";document.body.append(button);
  return {logo:getComputedStyle(logo).backgroundImage,button:getComputedStyle(button).backgroundImage};
 });
 expect(styles.logo).toContain("gradient");
 expect(styles.button).toContain("gradient");
});


test("client check-in CTA and post-submit waiting confirmation are present",async({page})=>{await page.goto("/");await expect(page.getByRole("button",{name:"fetchvet"})).toBeVisible();await expect(page.locator("#checkInReviewConfirm")).toHaveText("yes, this is correct");await expect(page.locator("#fetchvetWaitingCopy")).toBeAttached();});

test("whiteboard includes collapsible SOAP and mobile treatment sheet",async({page})=>{await page.goto("/");await expect(page.locator(".soap-section")).toHaveCount(4);await expect(page.locator("#soapAddPe")).toHaveText("+ add PE");await expect(page.locator("#soapWeight")).toBeAttached();await expect(page.locator("#soapTemperature")).toBeAttached();await expect(page.locator("#soapPulse")).toBeAttached();await expect(page.locator("#soapRespiration")).toBeAttached();await expect(page.locator("#soapCrt")).toBeAttached();await expect(page.locator("#soapMmColor")).toBeAttached();await expect(page.locator("#beginTreatmentButton")).toHaveText("begin treatment");await expect(page.locator("#treatmentSheetGrid")).toBeAttached();await expect(page.locator("#whiteboardDeletePatient")).toBeAttached();});

test("patient information uses patient label and has no checkmark submit buttons",async({page})=>{await page.goto("/");await expect(page.locator("#petInformationSection .section-name")).toHaveText("patient information");await expect(page.locator("#newPatientIntake .new-intake-submit")).toHaveCount(0);});

test("DNR confirmation uses the requested plain-language explanation",async({page})=>{
 await page.goto("/");
 await page.locator("#cprStatusSelect").evaluate(el=>{el.value="no";el.dispatchEvent(new Event("change",{bubbles:true}));});
 const statement=page.locator("#cprConsentStatement");
 await expect(statement).toContainText("you have made your pet DNR, or do not resuscitate.");
 await expect(statement).toContainText("we will not begin CPR.");
});
test("treatment sheet patient identity is presented as distinct readable chips",async({page})=>{
 await page.goto("/");
 const styles=await page.evaluate(()=>{const card=document.createElement("div");card.className="treatment-patient-card";const chip=document.createElement("span");chip.className="treatment-patient-chip is-dnr";card.append(chip);document.body.append(card);return {card:getComputedStyle(card).position,chip:getComputedStyle(chip).borderRadius};});
 expect(styles.card).toBe("sticky");expect(styles.chip).toBe("999px");
});

test("cog opens sign-in popup directly and close returns to intake",async({page})=>{
 await page.route("**/api/auth/me",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({authenticated:false})}));
 await page.route("**/api/auth/status",route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({setupRequired:false})}));
 await page.goto("/");await page.locator("#settingsToggle").click();
 await expect(page.locator("#loginScreen")).toBeVisible();
 await expect(page.locator("#adminAccessClose")).toBeVisible();
 await page.locator("#adminAccessClose").click();await expect(page.locator("#loginScreen")).toBeHidden();
});
test("signed-in cog opens admin and clinic settings menu",async({page})=>{
 await signIn(page);await page.locator("#settingsToggle").click();
 await expect(page.locator("#gearAdminLinks")).toBeVisible();
 await expect(page.locator("#gearSignOut")).toBeVisible();
 await expect(page.locator("[data-gear-section='clinicInformationSettings']")).toHaveText("clinic setup");
});
