const { test, expect } = require("@playwright/test");

async function signIn(page) {
  await page.route("**/api/auth/me", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({authenticated:false})}));
  await page.route("**/api/auth/status", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({setupRequired:false})}));
  await page.route("**/api/auth/login", route => route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({ok:true,user:{username:"test-admin",role:"admin",clinic_name:"Example Emergency Animal Hospital",clinic_email:"clinic@example.com"}})}));
  await page.goto("/");
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#admitpet")).toBeVisible();
  await page.locator("#fourthButton").click();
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
  await page.locator("#fourthButton").click();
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

test("dog unsure breed reveals the dog-size follow-up", async ({ page }) => {
  await openPetInformation(page);
  await page.locator('[data-pet-type="dog"]').click();
  await expect(page.locator("#petBreedTrigger")).toBeVisible();
  await page.locator("#petBreedTrigger").click();
  await page.locator('[data-breed-choice="unsure"]').click();
  await expect(page.locator("#petDogSizeMenu")).toBeVisible();
  await expect(page.locator("#petCatCoatMenu")).toBeHidden();
});

test("cat unsure breed reveals the haircoat follow-up", async ({ page }) => {
  await openPetInformation(page);
  await page.locator('[data-pet-type="cat"]').click();
  await page.locator("#petBreedTrigger").click();
  await page.locator('[data-breed-choice="unsure"]').click();
  await expect(page.locator("#petCatCoatMenu")).toBeVisible();
  await expect(page.locator("#petDogSizeMenu")).toBeHidden();
});

test("other pet type reveals its text entry and confirmation", async ({ page }) => {
  await openPetInformation(page);
  await page.locator('[data-pet-type="other"]').click();
  await expect(page.locator("#petTypeOther")).toBeVisible();
  await page.locator("#petTypeOther").fill("rabbit");
  await expect(page.locator("#confirmPetTypeOther")).toBeVisible();
});


test("gender selection reveals the matching fixed-status choices", async ({ page }) => {
  await openPetInformation(page);
  const gender=page.locator("#petGender");
  const fixed=page.locator("#petFixedStatus");
  await expect(gender).toBeVisible();
  await expect(fixed).toBeHidden();
  await gender.selectOption("male");
  await expect(fixed).toBeVisible();
  await expect(fixed.locator("option").allTextContents()).resolves.toEqual(["is your pet fixed?","yes, he is neutered","no, he’s intact","unsure"]);
  await gender.selectOption("female");
  await expect(fixed.locator("option").allTextContents()).resolves.toEqual(["is your pet fixed?","yes, she is spayed","no, she’s intact","unsure"]);
  await gender.selectOption("unknown");
  await expect(fixed).toBeHidden();
});

test("Next moves focus without opening the next native menu", async ({ page }) => {
  await signIn(page);
  await expect(page.locator("#admitpet")).toHaveAttribute("open", "");
  await page.locator("#familyContactSection > summary").click();
  const first=page.locator("#familyContactName");
  const last=page.locator("#familyContactLastName");
  const pronouns=page.locator("#familyContactPronouns");
  await first.fill("Alex");
  await first.locator("xpath=following-sibling::button[1]").click();
  await expect(last).toBeFocused();
  await last.fill("Taylor");
  await last.locator("xpath=following-sibling::button[1]").click();
  await expect(pronouns).toBeFocused();
  await expect(pronouns).toHaveJSProperty("size",0);
});

test("does not persist CPR decisions in browser storage", async ({ page }) => {
  await signIn(page);
  await expect(page.locator("#admitpet")).toHaveAttribute("open", "");
  await page.locator("#cprStatusSection > summary").click();
  await page.locator("#cprStatusSelect").selectOption("yes");
  await expect(page.locator("#cprConsentMessage")).toBeVisible();
  await page.locator("#cprConsentAgree").click();
  const keys = await page.evaluate(() => Object.keys(window.localStorage));
  expect(keys.some(key => key.toLowerCase().includes("consent"))).toBe(false);
});

test("admin opens the password-protected staff workspace and whiteboard", async ({ page }) => {
  await signIn(page);
  const whiteboard = page.locator("#whiteboard");
  await expect(whiteboard).toBeVisible();
  await expect(whiteboard.locator("summary")).toContainText("whiteboard");
  await whiteboard.locator("> summary").click();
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
  await page.locator("#whiteboard").locator("> summary").click();
  await page.locator(".whiteboard-patient").click();
  await expect(page.locator("#clinicalCaseForm")).toBeVisible();
  await expect(page.locator("#whiteboardDetailTitle")).toContainText("Milo");
  await page.locator("#clinicalPresentingConcern").fill("vomiting and lethargy");
  await page.locator("#clinicalWeightValue").fill("12.4");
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
  await page.locator("#treatmentOrderForm button[type=submit]").click();
  await expect(page.locator("#treatmentOrderList")).toContainText("IV catheter placement");
  await page.locator("#treatmentOrderList select").selectOption("completed");
  await expect(page.locator("#treatmentOrderList select")).toHaveValue("completed");
  await page.locator("#clinicalObservationLabel").fill("heart rate");
  await page.locator("#clinicalObservationValue").fill("120");
  await page.locator("#clinicalObservationUnit").fill("bpm");
  await page.locator("#clinicalObservationForm button[type=submit]").click();
  await expect(page.locator("#clinicalObservationList")).toContainText("heart rate");
});
