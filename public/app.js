let pageScrollLocked = false;
let savedPageScrollY = 0;
function hasVisibleExpandedMenu() {
  return Array.from(document.querySelectorAll("details[open]")).some((menu) => {
    return menu.parentElement && !menu.parentElement.closest("details:not([open])");
  });
}
function syncPageScrolling() {
  const shouldAllowScroll = hasVisibleExpandedMenu();
  const root = document.documentElement;
  const page = document.body;
  if (shouldAllowScroll && pageScrollLocked) {
    root.classList.remove("page-scroll-locked");
    page.classList.remove("page-scroll-locked");
    page.style.removeProperty("--locked-scroll-y");
    pageScrollLocked = false;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, savedPageScrollY);
    requestAnimationFrame(() => { root.style.removeProperty("scroll-behavior"); });
  } else if (!shouldAllowScroll && !pageScrollLocked) {
    savedPageScrollY = window.scrollY || window.pageYOffset || 0;
    page.style.setProperty("--locked-scroll-y", `${-savedPageScrollY}px`);
    root.classList.add("page-scroll-locked");
    page.classList.add("page-scroll-locked");
    pageScrollLocked = true;
  }
}
document.addEventListener("toggle", syncPageScrolling, true);
syncPageScrolling();

function getVisibleTextFields() {
  return Array.from(document.querySelectorAll("#workspace input.text-input, #workspace textarea.text-input, #workspace select.text-input"))
    .filter((field) => !field.disabled && !field.readOnly && !field.hidden && field.getClientRects().length);
}
document.addEventListener("focusin", (event) => {
  const field = event.target;
  if (!field.matches("#workspace input.text-input, #workspace textarea.text-input")) return;
  const fields = getVisibleTextFields();
  const index = fields.indexOf(field);
  field.setAttribute("enterkeyhint", index >= 0 && index < fields.length - 1 ? "next" : "done");
});
document.addEventListener("keydown", (event) => {
  const field = event.target;
  if (event.key !== "Enter" || !field.matches("#workspace input.text-input, #workspace textarea.text-input")) return;
  if (field.tagName === "TEXTAREA" && !event.shiftKey) return;
  event.preventDefault();
  const fields = getVisibleTextFields();
  const index = fields.indexOf(field);
  const nextField = index >= 0 ? fields[index + 1] : null;
  if (nextField) {
    nextField.focus();
    nextField.scrollIntoView({block:"nearest",behavior:"smooth"});
  } else {
    field.blur();
  }
});
const loginForm = document.getElementById("loginForm");
const loginScreen = document.getElementById("loginScreen");
const workspace = document.getElementById("workspace");
const loginCard = loginForm.closest(".login-card");
const loginTitle = document.getElementById("loginTitle");
const loginCopy = loginCard.querySelector(".login-copy");
const usernameInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const usernameLabel = loginCard.querySelector('label[for="email"]');
usernameInput.type = "text";
usernameInput.name = "username";
usernameInput.autocomplete = "username";
usernameInput.placeholder = "clinic username";
usernameLabel.textContent = "Username";
usernameInput.required = true;
passwordInput.required = true;
const authMessage = document.createElement("p");
authMessage.className = "login-copy";
authMessage.setAttribute("role","status");
authMessage.setAttribute("aria-live","polite");
loginForm.append(authMessage);
const setupForm = document.createElement("form");
setupForm.className = "login-card login-form";
setupForm.hidden = true;
setupForm.innerHTML = '<p class="eyebrow">ADMIN SETUP</p><h1>Clinic information</h1><p class="login-copy">Set up the clinic and its first administrator account.</p><div class="login-field" id="setupCodeField"><label class="field-label" for="setupCode">One-time clinic setup code</label><input class="text-input" id="setupCode" name="setupCode" type="password" minlength="24" maxlength="256" autocomplete="off" required></div><div class="login-field"><label class="field-label" for="setupClinicName">Clinic name</label><input class="text-input" id="setupClinicName" name="clinicName" maxlength="120" autocomplete="organization" required></div><div class="login-field"><label class="field-label" for="setupClinicEmail">Clinic email</label><input class="text-input" id="setupClinicEmail" name="clinicEmail" type="email" maxlength="254" autocomplete="email" required></div><div class="login-field"><label class="field-label" for="setupUsername">Create administrator username</label><input class="text-input" id="setupUsername" name="username" minlength="3" maxlength="32" pattern="[A-Za-z0-9._-]+" autocomplete="username" required></div><div class="login-field"><label class="field-label" for="setupPassword">Create password</label><input class="text-input" id="setupPassword" name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password" required><p class="login-copy">Use at least 12 characters. This password is stored as a salted, one-way hash.</p></div><button class="primary-btn" type="submit">Create clinic account</button>';
loginForm.before(setupForm);
const settingsToggle=document.getElementById("settingsToggle"),gearMenu=document.getElementById("gearMenu"),gearSignIn=document.getElementById("gearSignIn"),gearAdminLinks=document.getElementById("gearAdminLinks"),logoutButton=document.getElementById("gearSignOut");
function closeGearMenu(){gearMenu.hidden=true;settingsToggle.setAttribute("aria-expanded","false");}
settingsToggle.addEventListener("click",()=>{if(!staffAuthenticated){void openAdminAccess();return;}gearMenu.hidden=!gearMenu.hidden;settingsToggle.setAttribute("aria-expanded",String(!gearMenu.hidden));});
gearSignIn.addEventListener("click",async()=>{closeGearMenu();await openAdminAccess();});
logoutButton.addEventListener("click",()=>{void signOutStaff("signed out");});
gearMenu.addEventListener("click",event=>{const b=event.target.closest("[data-gear-target],[data-gear-section]");if(!b)return;closeGearMenu();const id=b.dataset.gearTarget,sectionId=b.dataset.gearSection;if(id){const el=document.getElementById(id);if(el){el.hidden=false;el.open=true;el.scrollIntoView({block:"start",behavior:"smooth"});}}if(sectionId){const el=document.getElementById(sectionId);if(el){const parent=el.closest("details.module"),detail=el.closest("details.section");if(parent){parent.hidden=false;parent.open=true;}if(detail)detail.open=true;el.scrollIntoView({block:"center",behavior:"smooth"});}}});
document.addEventListener("click",e=>{if(!gearMenu.hidden&&!gearMenu.contains(e.target)&&!settingsToggle.contains(e.target))closeGearMenu();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!gearMenu.hidden){closeGearMenu();settingsToggle.focus();}});
const clientModule=document.getElementById("admitpet");
const staffModule=document.getElementById("fetchvet");
const whiteboardModuleElement=document.getElementById("whiteboard");
let staffAuthenticated=false;
function showClientWorkspace() {
  staffAuthenticated=false;if(staffIdleTimer)clearTimeout(staffIdleTimer);
  loginScreen.hidden=true;
  workspace.hidden=false;
  gearSignIn.hidden=false;gearAdminLinks.hidden=true;logoutButton.hidden=true;closeGearMenu();
  staffModule.hidden=false;
  staffModule.open=false;
  whiteboardModuleElement.hidden=true;
  clientModule.hidden=false;
  clientModule.open=false;
  window.scrollTo({top:0,behavior:"smooth"});
}
function showWorkspace(user) {
  staffAuthenticated=true;staffLastActivity=Date.now();scheduleStaffIdleCheck();
  loginScreen.hidden=true;
  workspace.hidden=false;
  gearSignIn.hidden=true;gearAdminLinks.hidden=false;logoutButton.hidden=false;
  staffModule.hidden=false;
  whiteboardModuleElement.hidden=false;
  clientModule.hidden=false;
  document.getElementById("adminClinicName").textContent=user?.clinic_name || user?.clinic?.name || "not available";
  document.getElementById("adminClinicEmail").textContent=user?.clinic_email || user?.clinic?.email || "not available";
  clientModule.open=true;
  staffModule.open=true;
  window.scrollTo({top:0,behavior:"smooth"});
  const whiteboard=document.getElementById("whiteboard");
  if(whiteboard && whiteboard.open) loadWhiteboard();
}
let testModeEnabled=false;
let testBypassRequested=false;

const STAFF_IDLE_MS=300000;let staffLastActivity=Date.now(),staffIdleTimer=null,lastActivityPing=0;
async function signOutStaff(reason="session expired"){if(staffIdleTimer)clearTimeout(staffIdleTimer);try{await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:"{}"});}catch{}staffAuthenticated=false;showClientWorkspace();if(reason==="idle timeout"){authMessage.textContent="you were signed out after 5 minutes of inactivity. please sign in again.";loginScreen.hidden=false;}}
function scheduleStaffIdleCheck(){if(staffIdleTimer)clearTimeout(staffIdleTimer);if(!staffAuthenticated)return;staffIdleTimer=setTimeout(async()=>{if(Date.now()-staffLastActivity<STAFF_IDLE_MS){scheduleStaffIdleCheck();return;}try{const r=await fetch("/api/auth/me",{credentials:"same-origin",cache:"no-store"}),d=await r.json();if(d.authenticated){staffLastActivity=Date.now();scheduleStaffIdleCheck();return;}}catch{}await signOutStaff("idle timeout");},Math.max(0,STAFF_IDLE_MS-(Date.now()-staffLastActivity)));}
async function recordStaffActivity(){if(!staffAuthenticated)return;staffLastActivity=Date.now();scheduleStaffIdleCheck();if(Date.now()-lastActivityPing<45000)return;lastActivityPing=Date.now();try{const r=await fetch("/api/auth/activity",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:"{}"});if(r.status===401)await signOutStaff("idle timeout");}catch{}}
["pointerdown","keydown","touchstart","scroll"].forEach(type=>document.addEventListener(type,recordStaffActivity,{passive:true}));
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&staffAuthenticated)void recordStaffActivity();});

async function openAdminAccess() {
  if(staffAuthenticated) { staffModule.open=true; return; }
  await refreshAuthScreen();
  if(staffAuthenticated) return;
  loginScreen.hidden=false;
  const clinicNameField=document.getElementById("setupClinicName");
  if(!setupForm.hidden && clinicNameField) clinicNameField.focus();
  else usernameInput.focus();
}
staffModule.addEventListener("toggle",()=>{
  if(staffModule.open && !staffAuthenticated) {
    staffModule.open=false;
    void openAdminAccess();
  }
});

document.getElementById("adminAccessClose").addEventListener("click",()=>{loginScreen.hidden=true;});
loginScreen.addEventListener("click",event=>{if(event.target===loginScreen) loginScreen.hidden=true;});
async function refreshAuthScreen() {
  try {
    const sessionResponse=await fetch("/api/auth/me",{credentials:"same-origin",cache:"no-store"});
    const session=sessionResponse.ok?await sessionResponse.json():{authenticated:false};
    if(session.authenticated) { showWorkspace(session.user); return; }
    const response=await fetch("/api/auth/status",{credentials:"same-origin",cache:"no-store"});
    const result=await response.json();
    if(!response.ok) throw new Error(result.error||"Admin access is unavailable.");
    testModeEnabled=result.testMode===true;
    setupForm.hidden=!testModeEnabled && (!result.setupRequired || !result.setupEnabled);
    loginForm.hidden=testModeEnabled || (!!result.setupRequired && !!result.setupEnabled);
    const setupLocked=!!result.setupRequired && !result.setupEnabled && !testModeEnabled;
    usernameInput.disabled=setupLocked;
    passwordInput.disabled=setupLocked;
    loginForm.querySelector('button[type="submit"]').disabled=setupLocked;
    const setupCodeField=document.getElementById("setupCodeField");
    const setupCodeInput=document.getElementById("setupCode");
    setupCodeField.hidden=testModeEnabled;
    setupCodeInput.required=!testModeEnabled;
    loginTitle.textContent=result.setupRequired?(result.setupEnabled || testModeEnabled?"Clinic information":"Clinic setup unavailable"):"Admin password";
    loginCopy.textContent=result.setupRequired?(testModeEnabled?"Enter clinic details. For preview testing only, clinic name 091811 opens the test workspace.":result.setupEnabled?"Create the clinic’s first administrator account.":"Clinic initiation is locked until the preview setup secret is configured."):"Enter your clinic username and password.";
    authMessage.textContent="";
  } catch(error) {
    setupForm.hidden=true;
    loginForm.hidden=false;
    authMessage.textContent=error.message||"Admin access is unavailable.";
  }
  showClientWorkspace();
}
async function postAuth(path,payload) {
  const response=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},credentials:"same-origin",body:JSON.stringify(payload)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(result.error||"Account action failed.");
  return result;
}
loginForm.addEventListener("submit",async(event)=>{
  event.preventDefault();
  authMessage.textContent="signing in…";
  const submit=loginForm.querySelector('button[type="submit"]');
  submit.disabled=true;
  try {
    const result=await postAuth("/api/auth/login",{username:usernameInput.value.trim(),password:passwordInput.value});
    passwordInput.value="";
    showWorkspace(result.user);
  } catch(error) { authMessage.textContent=error.message; }
  finally { submit.disabled=false; }
});
const testClinicNameInput=document.getElementById("setupClinicName");
testClinicNameInput.addEventListener("input",async()=>{
  if(!testModeEnabled || testBypassRequested || testClinicNameInput.value.trim()!=="091811") return;
  testBypassRequested=true;
  const message=setupForm.querySelector(".setup-error")||document.createElement("p");
  message.className="login-copy setup-error";
  message.setAttribute("role","status");
  if(!message.parentNode) setupForm.append(message);
  message.textContent="opening preview test workspace…";
  try {
    const result=await postAuth("/api/auth/test-bypass",{clinicName:testClinicNameInput.value.trim()});
    showWorkspace(result.user);
  } catch(error) {
    testBypassRequested=false;
    message.textContent=error.message||"Preview test access is unavailable.";
  }
});
setupForm.addEventListener("submit",async(event)=>{
  event.preventDefault();
  const submit=setupForm.querySelector('button[type="submit"]');
  submit.disabled=true;
  const message=setupForm.querySelector(".setup-error")||document.createElement("p");
  message.className="login-copy setup-error";
  message.setAttribute("role","alert");
  if(!message.parentNode) setupForm.append(message);
  message.textContent="creating clinic account…";
  try {
    const result=await postAuth("/api/auth/setup",{
      setupCode:document.getElementById("setupCode").value,
      clinicName:document.getElementById("setupClinicName").value.trim(),
      clinicEmail:document.getElementById("setupClinicEmail").value.trim(),
      username:document.getElementById("setupUsername").value.trim(),
      password:document.getElementById("setupPassword").value
    });
    document.getElementById("setupPassword").value="";
    document.getElementById("setupCode").value="";
    showWorkspace(result.user);
  } catch(error) { message.textContent=error.message; }
  finally { submit.disabled=false; }
});
void refreshAuthScreen();

const checkInReview = document.getElementById("checkInReview");
const checkInReviewRows = document.getElementById("checkInReviewRows");
const checkInReviewEdit = document.getElementById("checkInReviewEdit");
const checkInReviewConfirm = document.getElementById("checkInReviewConfirm");
const completeCheckInSection = Array.from(document.querySelectorAll("#admitpet .section")).find(section => section.querySelector("summary .section-name")?.textContent.trim() === "fetchvet");
const reviewValue = value => value && value.trim() ? value.trim() : "Not entered";
function openCheckInReview() {
  const ageType = document.getElementById("petAgeType").value;
  const dobValue = document.getElementById("petApproxAge").value.trim();
  const calculatedAgeValue = document.getElementById("petCalculatedAge").textContent.trim();
  const estimateValue = document.getElementById("petEstimatedAge").value.trim();
  const confirmedEstimate = document.getElementById("petConfirmedEstimate").textContent.trim();
  const ageValue = ageType === "dob" ? dobValue + (calculatedAgeValue ? " (" + calculatedAgeValue + ")" : "") : ageType === "estimate" ? estimateValue + (confirmedEstimate ? " (" + confirmedEstimate + ")" : "") : ageType === "unsure" ? "unsure" : "";
  const genderValue = document.getElementById("petGender").value;
  const fixedStatusValue = document.getElementById("petFixedStatus").value;
  const cpr = document.getElementById("cprStatusSelect");
  const cprOption = cpr.options[cpr.selectedIndex];
  const contactType = document.getElementById("patientIdType").value;
  const contactValue = contactType === "phone" ? (document.getElementById("familyContactPhone")?.value.trim() || confirmedContactValue) : contactType === "email" ? (document.getElementById("familyContactEmail")?.value.trim() || confirmedContactValue) : "in-person";
  const petTypeValue = document.getElementById("petTypeSelect").value === "other" ? document.getElementById("petTypeOther").value : document.getElementById("petTypeSelect").value;
  const pronounsValue = document.getElementById("familyContactPronouns").value === "other"
    ? document.getElementById("familyContactPronounsOther").value
    : document.getElementById("familyContactPronouns").value;
  const rows = [
    ["Pet name",reviewValue(document.getElementById("cprPatientPetName").value)],
    ["Pet type",reviewValue(petTypeValue)],
    ["Breed",reviewValue(document.getElementById("petBreed").value)],
    ["Size",reviewValue(document.getElementById("petDogSizeMenu").value || document.getElementById("petDogSize").value)],
    ["Haircoat",reviewValue(document.getElementById("petCatCoatMenu").value)],
    ["Color",reviewValue(document.getElementById("petColorOptions").value)],
    ["Vaccines",reviewValue(window.fetchvetPatientInfoV2?.vaccines || "")],
    ["Monthly preventives",reviewValue(window.fetchvetPatientInfoV2?.preventives || "")],
    ["Medical conditions or recent surgery",reviewValue(document.getElementById("newMedicalHistory")?.value || "")],
    ["Current medications",reviewValue(document.getElementById("newMedications")?.value || "")],
    [ageType === "dob" ? "Date of birth" : "Age",reviewValue(ageValue)],
    ["Gender",reviewValue(genderValue)],
    ["Is your pet fixed?",reviewValue(fixedStatusValue)],
    ["Family first name",reviewValue(document.getElementById("familyContactName").value)],
    ["Family last name",reviewValue(document.getElementById("familyContactLastName").value)],
    ["Pronouns",reviewValue(pronounsValue)],
    ["Family phone",reviewValue(document.getElementById("familyContactPhone").value)],
    ["Family email",reviewValue(document.getElementById("familyContactEmail").value)],
    ["Mailing address",reviewValue(document.getElementById("familyContactAddress").value)],
    ["CPR status",cpr.value && cpr.value !== "explain" ? cprOption.textContent.trim() : "Not selected"],
    ["Contact method",reviewValue(contactType)],
    ["Contact information",reviewValue(contactValue)]
  ];
  document.getElementById("checkInSubmissionStatus").textContent = "";
  checkInReviewRows.replaceChildren();
  rows.forEach(([label,value]) => {
    const row=document.createElement("div");
    row.className="review-row";
    const term=document.createElement("dt");
    term.textContent=label;
    const detail=document.createElement("dd");
    detail.textContent=value;
    row.append(term,detail);
    checkInReviewRows.append(row);
  });
  checkInReview.hidden=false;
}
const confirmContactDetails = document.getElementById("confirmContactDetails");
const contactDetailsSummary = document.getElementById("contactDetailsSummary");
let confirmedContactValue = "";
let contactDetailsConfirmed = false;
if(completeCheckInSection) {
  completeCheckInSection.addEventListener("toggle",()=>{ if(!completeCheckInSection.open) checkInReview.hidden=true; });
}
confirmContactDetails.addEventListener("click",()=>{
  if(patientIdType.value === "in-person") {
    contactDetailsSummary.textContent = "in-person";
    contactDetailsSummary.hidden = false;
    patientIdType.hidden = true;
    confirmContactDetails.hidden = true;
    contactDetailsConfirmed = true;
    openCheckInReview();
    return;
  }
  if(!validContactDetails()) {
    const contactType=patientIdType.value;
    if(contactType==="phone") patientPhone.reportValidity();
    else if(contactType==="email") patientEmail.reportValidity();
    return;
  }
  confirmedContactValue = patientIdType.value === "phone" ? patientPhone.value.trim() : patientEmail.value.trim();
  contactDetailsConfirmed = true;
  contactDetailsSummary.textContent = patientIdType.value;
  contactDetailsSummary.hidden = false;
  patientIdType.hidden = true;
  patientPhone.hidden = true;
  patientEmail.hidden = true;
  confirmContactDetails.hidden = true;
  openCommunicationConsent();
});
contactDetailsSummary.addEventListener("click",()=>{
  contactDetailsConfirmed = false;
  contactDetailsSummary.hidden = true;
  patientIdType.hidden = false;
  if(patientIdType.value === "phone") { patientPhone.hidden = false; patientPhone.focus(); }
  if(patientIdType.value === "email") { patientEmail.hidden = false; patientEmail.focus(); }
  confirmContactDetails.hidden = false;
});
checkInReviewEdit.addEventListener("click",()=>{checkInReview.hidden=true;if(completeCheckInSection) completeCheckInSection.open=true;});
document.getElementById("fetchvetSubmitCheckin")?.addEventListener("click",()=>{const phone=document.getElementById("familyContactPhone").value.trim();const email=document.getElementById("familyContactEmail").value.trim();patientIdType.value=phone?"phone":email?"email":"in-person";confirmedContactValue=phone||email||"in-person";contactDetailsConfirmed=true;openCheckInReview();});
document.getElementById("fetchvetWaitingDismiss")?.addEventListener("click",()=>{document.getElementById("fetchvetWaitingMessage").hidden=true;});
checkInReviewConfirm.addEventListener("click",submitClientCheckIn);
const patientIdType = document.getElementById("patientIdType");
const patientPhone = document.getElementById("patientPhone");
const familyContactPhone = document.getElementById("familyContactPhone");
const patientEmail = document.getElementById("patientEmail");
const paperCheckInMessage = document.getElementById("paperCheckInMessage");
const cprStatusMessage = document.getElementById("cprStatusMessage");
const cprStatusSection = document.getElementById("cprStatusSection");
const cprStatusSelect = document.getElementById("cprStatusSelect");
const communicationConsentRecords = [];
const consentModal = document.getElementById("communicationConsentModal");
const consentQuestion = document.getElementById("communicationConsentQuestion");
const consentYes = document.getElementById("communicationConsentYes");
const consentNo = document.getElementById("communicationConsentNo");
let activeConsentDetails = null;
function selectedContactChannels() {
  const type = patientIdType.value;
  return {phone:type === "phone",email:type === "email"};
}
let paperCheckInDismissed = false;
function updatePatientIdField() {
  const channels = selectedContactChannels();
  confirmedContactValue = "";
  contactDetailsConfirmed = false;
  contactDetailsSummary.hidden = true;
  patientIdType.hidden = false;
  patientPhone.hidden = !channels.phone;
  patientEmail.hidden = !channels.email;
  confirmContactDetails.hidden = !patientIdType.value;
  paperCheckInMessage.hidden = patientIdType.value !== "in-person" || paperCheckInDismissed;
  patientPhone.required = channels.phone;
  patientEmail.required = channels.email;
  patientPhone.value = "";
  patientEmail.value = "";
  if (channels.phone) patientPhone.focus();
  if (channels.email) patientEmail.focus();
}
function formatPhoneNumber(value) {
  const digits = value.replace(/\D/g,"").slice(0,10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return digits.slice(0,3) + "-" + digits.slice(3);
  return digits.slice(0,3) + "-" + digits.slice(3,6) + "-" + digits.slice(6);
}
patientPhone.addEventListener("input",()=>{
  const cursor = patientPhone.selectionStart ?? patientPhone.value.length;
  const digitsBeforeCursor = patientPhone.value.slice(0,cursor).replace(/\D/g,"").length;
  const formatted = formatPhoneNumber(patientPhone.value);
  patientPhone.value = formatted;
  let nextCursor = 0;
  let digitsPlaced = 0;
  while (nextCursor < formatted.length && digitsPlaced < digitsBeforeCursor) {
    if (/\d/.test(formatted[nextCursor])) digitsPlaced++;
    nextCursor++;
  }
  while (formatted[nextCursor] === "-") nextCursor++;
  patientPhone.setSelectionRange(nextCursor,nextCursor);
});
familyContactPhone.addEventListener("input",()=>{
  const cursor = familyContactPhone.selectionStart ?? familyContactPhone.value.length;
  const digitsBeforeCursor = familyContactPhone.value.slice(0,cursor).replace(/\D/g,"").length;
  const formatted = formatPhoneNumber(familyContactPhone.value);
  familyContactPhone.value = formatted;
  let nextCursor = 0;
  let digitsPlaced = 0;
  while (nextCursor < formatted.length && digitsPlaced < digitsBeforeCursor) {
    if (/\d/.test(formatted[nextCursor])) digitsPlaced++;
    nextCursor++;
  }
  while (formatted[nextCursor] === "-") nextCursor++;
  familyContactPhone.setSelectionRange(nextCursor,nextCursor);
});
function validContactDetails() {
  const channels = selectedContactChannels();
  if (!channels.phone && !channels.email) return false;
  if (channels.phone && !patientPhone.checkValidity()) return false;
  if (channels.email && !patientEmail.checkValidity()) return false;
  if (channels.phone && !patientPhone.value.trim()) return false;
  if (channels.email && !patientEmail.value.trim()) return false;
  return true;
}
function openCommunicationConsent() {
  const channels = selectedContactChannels();
  if (!contactDetailsConfirmed || (!channels.phone && !channels.email) || !consentModal.hidden) return;
  activeConsentDetails = {channels,phone:patientPhone.value.trim(),email:patientEmail.value.trim()};
  const channelText = channels.phone ? "text messages" : "email";
  consentQuestion.textContent = "Do you consent to receive " + channelText + " about your pet’s treatment and care updates today? " +
    (channels.phone ? "Message and data rates may apply. You can reply STOP to a text at any time to stop texts. " : "You can ask the clinic to stop email updates at any time. ") +
    "Message frequency may vary. Consent is optional and is not a condition of receiving veterinary services.";
  consentModal.hidden = false;
  consentYes.focus();
}
function saveCommunicationConsent(consented, declinedToInPerson = false) {
  if (!activeConsentDetails) return;
  const record = {
    channels:activeConsentDetails.channels,
    phone:activeConsentDetails.phone,
    email:activeConsentDetails.email,
    purpose:"pet treatment and care updates for today only",
    decision:consented ? "consented" : "declined",
    recordedAt:new Date().toISOString(),
    method:"contact-field consent prompt"
  };
  communicationConsentRecords.push(record);
  consentModal.hidden = true;
  activeConsentDetails = null;
  openCheckInReview();
}
patientIdType.addEventListener("change",() => { paperCheckInDismissed = false; updatePatientIdField(); });
document.getElementById("paperCheckInDismiss").addEventListener("click",() => { paperCheckInDismissed = true; paperCheckInMessage.hidden = true; });
const cprConsentMessage = document.getElementById("cprConsentMessage");
const cprConsentAgree = document.getElementById("cprConsentAgree");
const cprConsentStatement = document.getElementById("cprConsentStatement");
const cprConsentRecords = [];
function saveCprPatientRecord(decision, method) {
  const petName = document.getElementById("cprPatientPetName").value.trim();
  const petTypeSelect = document.getElementById("petTypeSelect");
  const petType = petTypeSelect.value === "other" ? document.getElementById("petTypeOther").value.trim() : petTypeSelect.value;
  const record = {
    patient: {petName, petType},
    decision,
    statement: decision === "unsure" ? "" : cprConsentStatement.textContent,
    recordedAt: new Date().toISOString(),
    method
  };
  cprConsentRecords.push(record);
}
function openCprStatusMessage() {
  cprStatusMessage.hidden = false;
}
document.getElementById("cprStatusDismiss").addEventListener("click",() => {
  cprStatusMessage.hidden = true;
  cprStatusSelect.value = "";
});
const cprConsentUnsure = document.getElementById("cprConsentUnsure");
function openCprConsentMessage() {
  cprConsentMessage.hidden = false;
}
const cprUnsureMessage = document.getElementById("cprUnsureMessage");
cprStatusSelect.addEventListener("change",() => {
  cprChoiceConfirmed = false;
  if(cprStatusSelect.value === "explain") { openCprStatusMessage(); return; }
  if(cprStatusSelect.value === "no") cprStatusSelect.querySelector('option[value="no"]').textContent = "no, i do not want CPR";
  cprConsentMessage.hidden = true;
  cprUnsureMessage.hidden = true;
  if(cprStatusSelect.value === "yes") openCprConsentMessage();
  else if(cprStatusSelect.value === "unsure") {
    saveCprPatientRecord("unsure", "CPR status changed");
    cprChoiceConfirmed = true;
    maybeShowPatientInfoCompletion();
    cprUnsureMessage.querySelector("span").textContent = "no problem. speak with one of your pet’s care team members and make this decision together.";
    cprUnsureMessage.hidden = false;
  } else if(cprStatusSelect.value === "no") {
    document.getElementById("cprConsentStatement").textContent = "you have made your pet DNR, or do not resuscitate. this means we will not begin CPR. your veterinarian will inform you right away if your pet is showing any signs of life-threatening illness, then they will review your pet’s recommended next steps with you.";
    openCprConsentMessage();
  } else {
    document.getElementById("cprConsentStatement").textContent = "by choosing yes, you agree that you understand the risks of CPR. you also agree that the veterinarian in charge of your pet’s care has the right to deny or end life-saving interventions as they see fit. your pet’s care team will begin CPR, then your veterinarian will talk you through the next recommended steps.";
  }
});
document.getElementById("cprUnsureDismiss").addEventListener("click",() => {
  cprUnsureMessage.hidden = true;
  if(cprStatusSelect.value === "no") cprStatusSelect.querySelector('option[value="no"]').textContent = "no, make my pet DNR";
});
cprConsentUnsure.addEventListener("click",() => {
  cprStatusSelect.value = "unsure";
  saveCprPatientRecord("unsure", "CPR consent response");
  cprChoiceConfirmed = true;
  maybeShowPatientInfoCompletion();
  cprConsentMessage.hidden = true;
  cprUnsureMessage.querySelector("span").textContent = "no problem. speak with one of your pet’s care team members and make this decision together.";
  cprUnsureMessage.hidden = false;
});
cprConsentAgree.addEventListener("click",() => {
  if(cprStatusSelect.value === "no") {
    saveCprPatientRecord("DNR", "DNR consent agreement");
    cprChoiceConfirmed = true;
    maybeShowPatientInfoCompletion();
    cprStatusSelect.querySelector('option[value="no"]').textContent = "no, make my pet DNR";
  } else {
    cprStatusSelect.value = "yes";
    saveCprPatientRecord("yes", "CPR consent agreement");
    cprChoiceConfirmed = true;
    maybeShowPatientInfoCompletion();
  }
  cprConsentMessage.hidden = true;
});
patientPhone.addEventListener("keydown",event=>{if(event.key==="Enter"&&!patientPhone.hidden){event.preventDefault();confirmContactDetails.click();}});
patientEmail.addEventListener("keydown",event=>{if(event.key==="Enter"&&!patientEmail.hidden){event.preventDefault();confirmContactDetails.click();}});
consentYes.addEventListener("click",()=>saveCommunicationConsent(true));
consentNo.addEventListener("click",()=>saveCommunicationConsent(false,true));
consentModal.addEventListener("click",event=>{if(event.target===consentModal)saveCommunicationConsent(false);});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!consentModal.hidden)saveCommunicationConsent(false);});
const patientLocation = document.getElementById("patientLocation");
const locationSuggestions = document.getElementById("locationSuggestions");
const locationStorageKey = "fetchvet.patientLocations.v1";
const starterLocations = ["lobby","exam room","treatment","ICU","medicine","surgery","recovery","PT"];
let locationUsage = {};
let activeLocationIndex = -1;
let lastCommittedLocation = "";
try {
  const stored = JSON.parse(window.localStorage.getItem(locationStorageKey) || "{}");
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    locationUsage = Object.fromEntries(Object.entries(stored).filter(([name,count]) => typeof name === "string" && name.trim() && Number.isFinite(count) && count > 0));
  }
} catch (_) {}
function normalizedLocation(value) { return value.trim().replace(/\\s+/g," ").toLocaleLowerCase(); }
function saveLocationUsage() {
  try { window.localStorage.setItem(locationStorageKey,JSON.stringify(locationUsage)); } catch (_) {}
}
function knownLocations() {
  const names = new Map();
  starterLocations.forEach(name => names.set(normalizedLocation(name),name));
  Object.keys(locationUsage).forEach(name => {
    const key = normalizedLocation(name);
    if (key && !names.has(key)) names.set(key,name.trim());
  });
  return Array.from(names.entries()).map(([key,name]) => ({key,name,count:Number(locationUsage[key] || locationUsage[name] || 0)}))
    .sort((a,b) => b.count-a.count || starterLocations.indexOf(a.name)-starterLocations.indexOf(b.name) || a.name.localeCompare(b.name));
}
function recordLocation(value) {
  const name = value.trim().replace(/\\s+/g," ");
  const key = normalizedLocation(name);
  if (!key) return;
  const existing = knownLocations().find(item => item.key === key);
  const storedName = existing ? existing.key : key;
  locationUsage[storedName] = Number(locationUsage[storedName] || 0) + 1;
  saveLocationUsage();
  lastCommittedLocation = key;
}
function closeLocationSuggestions() {
  locationSuggestions.hidden = true;
  patientLocation.setAttribute("aria-expanded","false");
  patientLocation.removeAttribute("aria-activedescendant");
  activeLocationIndex = -1;
}
function renderLocationSuggestions() {
  const query = normalizedLocation(patientLocation.value);
  locationSuggestions.replaceChildren();
  const matches = query ? knownLocations().filter(item => item.name.toLocaleLowerCase().includes(query)).slice(0,3) : [];
  matches.forEach((item,index) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "location-suggestion";
    option.id = "location-option-" + index;
    option.setAttribute("role","option");
    option.setAttribute("aria-selected",String(index === activeLocationIndex));
    option.textContent = item.name;
    option.addEventListener("pointerdown",event => event.preventDefault());
    option.addEventListener("click",() => {
      patientLocation.value = item.name;
      recordLocation(item.name);
      closeLocationSuggestions();
      patientLocation.focus();
      patientLocation.dispatchEvent(new Event("change",{bubbles:true}));
    });
    locationSuggestions.append(option);
  });
  locationSuggestions.hidden = matches.length === 0;
  patientLocation.setAttribute("aria-expanded",String(matches.length > 0));
}
patientLocation.addEventListener("input",() => { activeLocationIndex=-1; renderLocationSuggestions(); });
patientLocation.addEventListener("focus",renderLocationSuggestions);
patientLocation.addEventListener("change",() => {
  const key = normalizedLocation(patientLocation.value);
  if (key && key !== lastCommittedLocation) recordLocation(patientLocation.value);
});
patientLocation.addEventListener("keydown",event => {
  const options = Array.from(locationSuggestions.querySelectorAll(".location-suggestion"));
  if (event.key === "Escape") { closeLocationSuggestions(); return; }
  if (event.key === "ArrowDown" && options.length) {
    event.preventDefault();
    activeLocationIndex=(activeLocationIndex+1)%options.length;
    options.forEach((option,index)=>option.setAttribute("aria-selected",String(index===activeLocationIndex)));
    patientLocation.setAttribute("aria-activedescendant",options[activeLocationIndex].id);
    options[activeLocationIndex].scrollIntoView({block:"nearest"});
  } else if (event.key === "ArrowUp" && options.length) {
    event.preventDefault();
    activeLocationIndex=activeLocationIndex<=0?options.length-1:activeLocationIndex-1;
    options.forEach((option,index)=>option.setAttribute("aria-selected",String(index===activeLocationIndex)));
    patientLocation.setAttribute("aria-activedescendant",options[activeLocationIndex].id);
    options[activeLocationIndex].scrollIntoView({block:"nearest"});
  } else if (event.key === "Enter" && activeLocationIndex>=0 && options[activeLocationIndex]) {
    event.preventDefault();
    options[activeLocationIndex].click();
  }
});
patientLocation.addEventListener("blur",() => {
  const key=normalizedLocation(patientLocation.value);
  if (key && key !== lastCommittedLocation) recordLocation(patientLocation.value);
  window.setTimeout(closeLocationSuggestions,120);
});
const initialExaminer = document.getElementById("initialExaminer");
const teamPicker = document.getElementById("teamPicker");
initialExaminer.addEventListener("focus", () => { teamPicker.hidden = false; });
const teamMemberInput = document.getElementById("teamMemberInput");
const teamChips = document.getElementById("teamChips");
const teamMembers = [];
function renderTeamMembers() {
  teamChips.replaceChildren();
  teamMembers.forEach((member, index) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.append(document.createTextNode(member));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + member);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      teamMembers.splice(index,1);
      renderTeamMembers();
    });
    chip.append(remove);
    teamChips.append(chip);
  });
}
function addTeamMember() {
  const value = teamMemberInput.value.trim();
  if (!value) return;
  teamMembers.push(value);
  teamMemberInput.value = "";
  renderTeamMembers();
  teamMemberInput.focus();
}
document.getElementById("addTeamMember").addEventListener("click", addTeamMember);
teamMemberInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { event.preventDefault(); addTeamMember(); }
});

const petTypeSelect = document.getElementById("petTypeSelect");
const petTypeOther = document.getElementById("petTypeOther");
const confirmPetTypeOther = document.getElementById("confirmPetTypeOther");
const petColorOptions=document.getElementById("petColorOptions");
petTypeOther.addEventListener("input",()=>{
  confirmPetTypeOther.hidden = !petTypeOther.value.trim();
});
confirmPetTypeOther.hidden = true;

confirmPetTypeOther.addEventListener("click",()=>{
 const enteredType=petTypeOther.value.trim();
 if(!enteredType){petTypeOther.focus();return;}
 petTypeSelect.options[petTypeSelect.selectedIndex].textContent="other";
  petBreedTrigger.hidden=true;
 petBreedChoice.hidden=true;
 petBreedChoiceMenu.hidden=true;
 petTypeOther.hidden=true;
 confirmPetTypeOther.hidden=true;
 resetPetColors();
 updatePetColorField();
 updateSectionConfirmations();
 petColorOptions.scrollIntoView({block:"nearest",behavior:"smooth"});
});


const petGender = document.getElementById("petGender");
const petFixedStatus = document.getElementById("petFixedStatus");
function updatePetFixedStatusOptions() {
  const gender = petGender.value;
  petFixedStatus.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = "is your pet fixed?";
  petFixedStatus.append(placeholder);
  if (gender === "male") {
    [["yes","yes, he is neutered"],["no","no, he’s intact"],["unsure","unsure"]].forEach(([value,label]) => {
      const option=document.createElement("option"); option.value=value; option.textContent=label; petFixedStatus.append(option);
    });
    petFixedStatus.hidden=false;
  } else if (gender === "female") {
    [["yes","yes, she is spayed"],["no","no, she’s intact"],["unsure","unsure"]].forEach(([value,label]) => {
      const option=document.createElement("option"); option.value=value; option.textContent=label; petFixedStatus.append(option);
    });
    petFixedStatus.hidden=false;
  } else {
    petFixedStatus.hidden=true;
  }
  updateSectionConfirmations();
}
petGender.addEventListener("change",updatePetFixedStatusOptions);
petFixedStatus.addEventListener("change",updateSectionConfirmations);

const petAgeType = document.getElementById("petAgeType");
const petAgeSummary = document.getElementById("petAgeSummary");
const petDobEntry = document.getElementById("petDobEntry");
const petEstimateEntry = document.getElementById("petEstimateEntry");
const petApproxAge = document.getElementById("petApproxAge");
const confirmPetDob = document.getElementById("confirmPetDob");
const petCalculatedAge = document.getElementById("petCalculatedAge");
const petEstimatedAge = document.getElementById("petEstimatedAge");
const confirmPetEstimate = document.getElementById("confirmPetEstimate");
const petConfirmedEstimate = document.getElementById("petConfirmedEstimate");
function showPetAgeEntry() {
  if (petAgeType.value === "unsure") {
    finishPetAgeSelection("age","unsure");
    updateSectionConfirmations();
    return;
  }
  petAgeSummary.hidden = true;
  petAgeType.hidden = false;
  petDobEntry.hidden = petAgeType.value !== "dob";
  petEstimateEntry.hidden = petAgeType.value !== "estimate";
}
function resetPetAgeSelection() {
  petAgeType.value = "";
  petAgeSummary.hidden = true;
  petAgeType.hidden = false;
  petDobEntry.hidden = true;
  petEstimateEntry.hidden = true;
  petApproxAge.value = "";
  petCalculatedAge.textContent = "";
  confirmPetDob.hidden = false;
  petEstimatedAge.value = "";
  petConfirmedEstimate.textContent = "";
  confirmPetEstimate.hidden = false;
}
petAgeType.addEventListener("change",showPetAgeEntry);
petAgeSummary.addEventListener("click",() => {
  resetPetAgeSelection();
  petAgeType.focus();
});
function finishPetAgeSelection(label, age) {
  petAgeSummary.replaceChildren();
  const labelSpan=document.createElement("span");
  labelSpan.className="pet-age-summary-label";
  labelSpan.textContent=label;
  const ageSpan=document.createElement("span");
  ageSpan.className="pet-age-summary-value";
  ageSpan.textContent=age;
  petAgeSummary.append(labelSpan,ageSpan);
  petAgeSummary.hidden = false;
  petAgeType.hidden = true;
  petDobEntry.hidden = true;
  petEstimateEntry.hidden = true;
}
function formatPetBirthDate(value) {
  const digits=value.replace(/[^0-9]/g,"").slice(0,6);
  if(digits.length<=2) return digits;
  if(digits.length<=4) return digits.slice(0,2)+"/"+digits.slice(2);
  return digits.slice(0,2)+"/"+digits.slice(2,4)+"/"+digits.slice(4);
}
function calculatePetAgeFromDob(value) {
  const parts=value.split("/");
  if(parts.length!==3||parts[0].length!==2||parts[1].length!==2||parts[2].length!==2) return null;
  const month=Number(parts[0]),day=Number(parts[1]),shortYear=Number(parts[2]);
  const year=shortYear<=69?2000+shortYear:1900+shortYear;
  const birth=new Date(year,month-1,day);
  const today=new Date();
  const now=new Date(today.getFullYear(),today.getMonth(),today.getDate());
  if(month<1||month>12||day<1||birth.getFullYear()!==year||birth.getMonth()!==month-1||birth.getDate()!==day||birth>now) return null;
  let months=(now.getFullYear()-year)*12+(now.getMonth()+1-month);
  if(now.getDate()<day) months--;
  if(months>=12) {
    const years=Math.floor(months/12),remaining=months%12;
    return remaining?years+" "+(years===1?"year":"years")+", "+remaining+" "+(remaining===1?"month":"months"):years+" "+(years===1?"year":"years");
  }
  if(months>=1) return months+" "+(months===1?"month":"months");
  const days=Math.floor((now-birth)/86400000);
  if(days>=7) {const weeks=Math.floor(days/7);return weeks+" "+(weeks===1?"week":"weeks");}
  return days+" "+(days===1?"day":"days");
}
petApproxAge.addEventListener("input",()=>{
  petApproxAge.value=formatPetBirthDate(petApproxAge.value);
  petCalculatedAge.textContent="";
  confirmPetDob.hidden=false;
});
confirmPetDob.addEventListener("click",()=>{
  const age=calculatePetAgeFromDob(petApproxAge.value.trim());
  if(age){petCalculatedAge.textContent=age;confirmPetDob.hidden=true;finishPetAgeSelection(petApproxAge.value.trim(),age);}
  else{petCalculatedAge.textContent="";confirmPetDob.hidden=false;petApproxAge.setCustomValidity("Please enter a valid date of birth.");petApproxAge.reportValidity();petApproxAge.setCustomValidity("");}
});
petApproxAge.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();confirmPetDob.click();}});
petApproxAge.addEventListener("blur",()=>{
  if(!petApproxAge.value.trim()) return;
  const age=calculatePetAgeFromDob(petApproxAge.value.trim());
  if(age){petCalculatedAge.textContent=age;confirmPetDob.hidden=true;finishPetAgeSelection(petApproxAge.value.trim(),age);}
});
function normalizeEstimatedPetAge(value) {
  const input=value.trim().toLowerCase().replace(/,/g," ").replace(/\s+/g," ").trim();
  const unitPattern="years?|yrs?|y|months?|mos?|m|weeks?|wks?|w|days?|d";
  const tokenPattern="(\\d+(?:\\.\\d+)?)\\s*("+unitPattern+")";
  const matches=[...input.matchAll(new RegExp(tokenPattern,"g"))];
  if(!matches.length) return null;
  const residue=input.replace(new RegExp(tokenPattern,"g"),"").replace(/[\s,]+/g,"");
  if(residue) return null;
  const aliases={y:0,yr:0,yrs:0,year:0,years:0,m:1,mo:1,mos:1,month:1,months:1,w:2,wk:2,wks:2,week:2,weeks:2,d:3,day:3,days:3};
  if(matches.length===1&&aliases[matches[0][2]]===0&&matches[0][1].includes(".")) {
    const totalMonths=Math.round(Number(matches[0][1])*12);
    if(!Number.isFinite(totalMonths)||totalMonths<=0) return null;
    const years=Math.floor(totalMonths/12),months=totalMonths%12;
    return years ? years+" "+(years===1?"year":"years")+(months?", "+months+" "+(months===1?"month":"months"):"") : months+" months";
  }
  const values=[];
  let previous=-1,total=0;
  for(const match of matches) {
    const amount=Number(match[1]),rank=aliases[match[2]];
    if(!Number.isSafeInteger(amount)||amount<=0||rank===undefined||rank<=previous) return null;
    previous=rank;
    const singular=["year","month","week","day"][rank];
    values.push(amount+" "+singular+(amount===1?"":"s"));
    total+=amount;
  }
  return total>0?values.join(", "):null;
}
petEstimatedAge.addEventListener("input",()=>{
  petConfirmedEstimate.textContent="";
  confirmPetEstimate.hidden=false;
});
function showPetAgeUnitReminder(){
  document.getElementById("petAgeUnitReminder").hidden=false;
}
function isNumberOnlyPetAge(value){
  return /^\d+(?:\.\d+)?$/.test(value.trim());
}
function closePetAgeUnitReminder(){
  document.getElementById("petAgeUnitReminder").hidden=true;
  petEstimatedAge.focus({preventScroll:true});
}
document.getElementById("petAgeUnitReminderDismiss").addEventListener("click",closePetAgeUnitReminder);
document.getElementById("petAgeUnitReminder").addEventListener("click",event=>{
  if(event.target.id==="petAgeUnitReminder") closePetAgeUnitReminder();
});
confirmPetEstimate.addEventListener("click",()=>{
  const value=petEstimatedAge.value.trim();
  const age=normalizeEstimatedPetAge(value);
  if(age){petConfirmedEstimate.textContent=age;confirmPetEstimate.hidden=true;finishPetAgeSelection("estimate",age);}
  else if(isNumberOnlyPetAge(value)){petConfirmedEstimate.textContent="";confirmPetEstimate.hidden=false;showPetAgeUnitReminder();}
  else{petConfirmedEstimate.textContent="";confirmPetEstimate.hidden=false;petEstimatedAge.setCustomValidity("Please enter an age in years, months, weeks, or days.");petEstimatedAge.reportValidity();petEstimatedAge.setCustomValidity("");}
});
petEstimatedAge.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();confirmPetEstimate.click();}});
petEstimatedAge.addEventListener("blur",()=>{
  if(!petEstimatedAge.value.trim()) return;
  const value=petEstimatedAge.value.trim();
  const age=normalizeEstimatedPetAge(value);
  if(age){petConfirmedEstimate.textContent=age;confirmPetEstimate.hidden=true;finishPetAgeSelection("estimate",age);}
  else if(isNumberOnlyPetAge(value)){petConfirmedEstimate.textContent="";confirmPetEstimate.hidden=false;showPetAgeUnitReminder();}
});



// Free-text fields commit on Enter and select fields commit on change.
function addPatientEntryConfirmation(fieldId, summaryLabel, allowEmpty = false, onConfirm = null) {
 const field=document.getElementById(fieldId);
 if(!field||field.dataset.keyboardSubmitReady==="true")return;
 field.dataset.keyboardSubmitReady="true";
 const submit=()=>{
  const value=field.tagName==="SELECT"?field.value:field.value.trim();
  if(!value&&!allowEmpty)return;
  if(typeof onConfirm==="function")onConfirm(field.value);
  field.blur();
 };
 if(field.tagName==="SELECT")field.addEventListener("change",submit);
 else field.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();submit();}});
}
addPatientEntryConfirmation("cprPatientPetName", "pet name");
// Pet type uses direct, accessible choices. Breed advances only after
// a breed (or the explicit unsure choice) has actually been selected.
addPatientEntryConfirmation("petBreed", "breed");
// The dedicated Next button below petTypeOther confirms this field.
addPatientEntryConfirmation("petDogSizeMenu", "size", false, value => {
  if (!value || petTypeSelect.value !== "dog" || !["unsure"].includes(petBreedInput.value.trim().toLowerCase())) return;
  petDogSize.value = value;
  const descriptor = value + " mix";
  petBreedInput.value = descriptor;
  petBreedInput.dataset.unknownSpecies = "false";
  petBreedTrigger.textContent = descriptor;
  petBreedEntry.hidden = true;
  petBreedChoice.hidden = true;
  petBreedSuggestions.hidden = true;
  document.getElementById("petDogSizeMenu").hidden = true;
  updatePetColorField();
  updateSectionConfirmations();
});
addPatientEntryConfirmation("petCatCoatMenu", "haircoat length", false, value => {
  if (!value || petTypeSelect.value !== "cat" || !["unsure"].includes(petBreedInput.value.trim().toLowerCase())) return;
  const breed = value === "short" ? "domestic shorthair" : value === "medium" ? "domestic mediumhair" : "domestic longhair";
  petBreedInput.value = breed;
  petBreedInput.dataset.unknownSpecies = "false";
  petBreedTrigger.textContent = breed;
  document.getElementById("petCatCoatMenu").hidden = true;
  petBreedEntry.hidden = true;
  petBreedChoice.hidden = true;
  petBreedSuggestions.hidden = true;
  updatePetColorField();
  updateSectionConfirmations();
});

addPatientEntryConfirmation("petColorOptions", "color");
addPatientEntryConfirmation("familyContactName", "first name");
addPatientEntryConfirmation("familyContactLastName", "last name");
addPatientEntryConfirmation("familyContactPronouns", "pronouns", true);
addPatientEntryConfirmation("familyContactPronounsOther", "pronouns");
addPatientEntryConfirmation("familyContactPhone", "phone");
addPatientEntryConfirmation("familyContactEmail", "email", true);
addPatientEntryConfirmation("familyContactAddress", "mailing address");
addPatientEntryConfirmation("patientPhone", "phone");
addPatientEntryConfirmation("patientEmail", "email", true);
addPatientEntryConfirmation("patientLocation", "location");
addPatientEntryConfirmation("initialExaminer", "initial examiner");


const familyContactAgeType = document.getElementById("familyContactAgeType");
const familyContactAgeSummary = document.getElementById("familyContactAgeSummary");
const familyContactDobEntry = document.getElementById("familyContactDobEntry");
const familyContactEstimateEntry = document.getElementById("familyContactEstimateEntry");
const familyContactDob = document.getElementById("familyContactDob");
const confirmFamilyContactDob = document.getElementById("confirmFamilyContactDob");
const familyContactCalculatedAge = document.getElementById("familyContactCalculatedAge");
const familyContactEstimatedAge = document.getElementById("familyContactEstimatedAge");
const confirmFamilyContactEstimate = document.getElementById("confirmFamilyContactEstimate");
const familyContactConfirmedEstimate = document.getElementById("familyContactConfirmedEstimate");
function showFamilyContactAgeEntry() {
  familyContactAgeSummary.hidden = true;
  familyContactAgeType.hidden = false;
  familyContactDobEntry.hidden = familyContactAgeType.value !== "dob";
  familyContactEstimateEntry.hidden = familyContactAgeType.value !== "estimate";
}
function resetFamilyContactAgeSelection() {
  familyContactAgeType.value = "";
  familyContactAgeSummary.hidden = true;
  familyContactAgeType.hidden = false;
  familyContactDobEntry.hidden = true;
  familyContactEstimateEntry.hidden = true;
  familyContactDob.value = "";
  familyContactCalculatedAge.textContent = "";
  confirmFamilyContactDob.hidden = false;
  familyContactEstimatedAge.value = "";
  familyContactConfirmedEstimate.textContent = "";
  confirmFamilyContactEstimate.hidden = false;
}
familyContactAgeType.addEventListener("change",showFamilyContactAgeEntry);
familyContactAgeSummary.addEventListener("click",() => {
  resetFamilyContactAgeSelection();
  familyContactAgeType.focus();
});
function finishFamilyContactAgeSelection(label, age) {
  familyContactAgeSummary.replaceChildren();
  const labelSpan=document.createElement("span");
  labelSpan.className="pet-age-summary-label";
  labelSpan.textContent=label;
  const ageSpan=document.createElement("span");
  ageSpan.className="pet-age-summary-value";
  ageSpan.textContent=age;
  familyContactAgeSummary.append(labelSpan,ageSpan);
  familyContactAgeSummary.hidden = false;
  familyContactAgeType.hidden = true;
  familyContactDobEntry.hidden = true;
  familyContactEstimateEntry.hidden = true;
}
function formatFamilyContactBirthDate(value) {
  const digits=value.replace(/[^0-9]/g,"").slice(0,6);
  if(digits.length<=2) return digits;
  if(digits.length<=4) return digits.slice(0,2)+"/"+digits.slice(2);
  return digits.slice(0,2)+"/"+digits.slice(2,4)+"/"+digits.slice(4);
}
function calculateFamilyContactAgeFromDob(value) {
  const parts=value.split("/");
  if(parts.length!==3||parts[0].length!==2||parts[1].length!==2||parts[2].length!==2) return null;
  const month=Number(parts[0]),day=Number(parts[1]),shortYear=Number(parts[2]);
  const year=shortYear<=69?2000+shortYear:1900+shortYear;
  const birth=new Date(year,month-1,day);
  const today=new Date();
  const now=new Date(today.getFullYear(),today.getMonth(),today.getDate());
  if(month<1||month>12||day<1||birth.getFullYear()!==year||birth.getMonth()!==month-1||birth.getDate()!==day||birth>now) return null;
  let months=(now.getFullYear()-year)*12+(now.getMonth()+1-month);
  if(now.getDate()<day) months--;
  if(months>=12) {
    const years=Math.floor(months/12),remaining=months%12;
    return remaining?years+" "+(years===1?"year":"years")+", "+remaining+" "+(remaining===1?"month":"months"):years+" "+(years===1?"year":"years");
  }
  if(months>=1) return months+" "+(months===1?"month":"months");
  const days=Math.floor((now-birth)/86400000);
  if(days>=7) {const weeks=Math.floor(days/7);return weeks+" "+(weeks===1?"week":"weeks");}
  return days+" "+(days===1?"day":"days");
}
familyContactDob.addEventListener("input",()=>{
  familyContactDob.value=formatFamilyContactBirthDate(familyContactDob.value);
  familyContactCalculatedAge.textContent="";
  confirmFamilyContactDob.hidden=false;
});
confirmFamilyContactDob.addEventListener("click",()=>{
  const age=calculateFamilyContactAgeFromDob(familyContactDob.value.trim());
  if(age){familyContactCalculatedAge.textContent=age;confirmFamilyContactDob.hidden=true;finishFamilyContactAgeSelection(familyContactDob.value.trim(),age);}
  else{familyContactCalculatedAge.textContent="";confirmFamilyContactDob.hidden=false;familyContactDob.setCustomValidity("Please enter a valid date of birth.");familyContactDob.reportValidity();familyContactDob.setCustomValidity("");}
});
familyContactDob.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();confirmFamilyContactDob.click();}});
function normalizeFamilyContactEstimatedAge(value) {
  const input=value.trim().toLowerCase().replace(/,/g," ").replace(/\s+/g," ").trim();
  const unitPattern="years?|yrs?|y|months?|mos?|m|weeks?|wks?|w|days?|d";
  const tokenPattern="(\\d+(?:\\.\\d+)?)\\s*("+unitPattern+")";
  const matches=[...input.matchAll(new RegExp(tokenPattern,"g"))];
  if(!matches.length) return null;
  const residue=input.replace(new RegExp(tokenPattern,"g"),"").replace(/[\s,]+/g,"");
  if(residue) return null;
  const aliases={y:0,yr:0,yrs:0,year:0,years:0,m:1,mo:1,mos:1,month:1,months:1,w:2,wk:2,wks:2,week:2,weeks:2,d:3,day:3,days:3};
  if(matches.length===1&&aliases[matches[0][2]]===0&&matches[0][1].includes(".")) {
    const totalMonths=Math.round(Number(matches[0][1])*12);
    if(!Number.isFinite(totalMonths)||totalMonths<=0) return null;
    const years=Math.floor(totalMonths/12),months=totalMonths%12;
    return years ? years+" "+(years===1?"year":"years")+(months?", "+months+" "+(months===1?"month":"months"):"") : months+" months";
  }
  const values=[];
  let previous=-1,total=0;
  for(const match of matches) {
    const amount=Number(match[1]),rank=aliases[match[2]];
    if(!Number.isSafeInteger(amount)||amount<=0||rank===undefined||rank<=previous) return null;
    previous=rank;
    const singular=["year","month","week","day"][rank];
    values.push(amount+" "+singular+(amount===1?"":"s"));
    total+=amount;
  }
  return total>0?values.join(", "):null;
}
familyContactEstimatedAge.addEventListener("input",()=>{
  familyContactConfirmedEstimate.textContent="";
  confirmFamilyContactEstimate.hidden=false;
});
confirmFamilyContactEstimate.addEventListener("click",()=>{
  const age=normalizeFamilyContactEstimatedAge(familyContactEstimatedAge.value);
  if(age){familyContactConfirmedEstimate.textContent=age;confirmFamilyContactEstimate.hidden=true;finishFamilyContactAgeSelection("estimate",age);}
  else{familyContactConfirmedEstimate.textContent="";confirmFamilyContactEstimate.hidden=false;familyContactEstimatedAge.setCustomValidity("Please enter an age in years, months, weeks, or days.");familyContactEstimatedAge.reportValidity();familyContactEstimatedAge.setCustomValidity("");}
});
familyContactEstimatedAge.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();confirmFamilyContactEstimate.click();}});




const familyContactTypeSelect = document.getElementById("familyContactTypeSelect");
const familyContactTypeOther = document.getElementById("familyContactTypeOther");
familyContactTypeSelect.addEventListener("change", () => {
  const isOther = familyContactTypeSelect.value === "other";
  familyContactTypeOther.hidden = !isOther;
  if (isOther) {
    const otherConfirm = familyContactTypeOther.nextElementSibling;
    if (otherConfirm?.matches("button.pet-age-confirm")) otherConfirm.hidden = false;
  } else {
    familyContactTypeOther.value = "";
    const otherConfirm = familyContactTypeOther.nextElementSibling;
    if (otherConfirm?.matches("button.pet-age-confirm")) otherConfirm.hidden = true;
  }
});
addPatientEntryConfirmation("familyContactName", "family contact name");
addPatientEntryConfirmation("familyContactTypeSelect", "family contact type");
addPatientEntryConfirmation("familyContactTypeOther", "family contact type");
familyContactTypeSelect.addEventListener("change", () => {
  const typeConfirm = familyContactTypeSelect.nextElementSibling;
  if (familyContactTypeSelect.value === "other" && typeConfirm?.matches("button.pet-age-confirm")) typeConfirm.hidden = true;
});



const petTypeChoiceGroup=document.getElementById("petTypeChoiceGroup");
const petBreedTrigger=document.getElementById("petBreedTrigger");
const petBreedChoice=document.getElementById("petBreedChoice");
const petBreedChoiceMenu=document.getElementById("petBreedChoiceMenu");
const petBreedEntry=document.getElementById("petBreedEntry");
const petBreedInput=document.getElementById("petBreed");
const petBreedSuggestions=document.getElementById("petBreedSuggestions");
const petDogSize=document.getElementById("petDogSize");
const dogColorVariants=["black","blue","brown","chocolate","cream","fawn","gold","gray","liver","red","rust","sable","silver","tan","white","brindle","merle","parti","black and tan","black and white","brown and white","red and white","tricolor","mostly white","mostly black"];
const catColorVariants=["black","blue","brown","chocolate","cream","gray","lilac","orange","red","silver","white","fawn","cinnamon","smoke","tabby","tortoiseshell","calico","torbie","pointed","bi-color","tri-color","mostly white","mostly black"];
const breedColorVariants={
 "labrador retriever":["black","chocolate","yellow"],
 "golden retriever":["light golden","golden","dark golden"],
 "german shepherd dog":["black and tan","black and red","sable","solid black","solid white"],
 "australian shepherd":["black","blue merle","red","red merle"],
 "border collie":["black and white","red and white","blue merle","red merle","tricolor","sable"],
 "french bulldog":["brindle","fawn","cream","white","pied","blue","blue fawn","chocolate","lilac"],
 "poodle":["black","white","apricot","cream","brown","silver","gray","red","blue","parti"],
 "dachshund":["red","cream","black and tan","chocolate and tan","black and cream","chocolate and cream","dapple","brindle","sable"],
 "rottweiler":["black and tan"],
 "doberman pinscher":["black and rust","red and rust","blue and rust","fawn and rust"],
 "beagle":["tricolor","lemon","red and white"],
 "husky":["black and white","gray and white","red and white","agouti","white"],
 "pembroke welsh corgi":["red","sable","fawn","black and tan"],
 "chihuahua":["black","white","cream","fawn","chocolate","blue","red","brindle","merle"],
 "siamese":["seal point","blue point","chocolate point","lilac point"],
 "ragdoll":["seal","blue","chocolate","lilac","flame","cream"],
 "bengal":["brown tabby","silver tabby","snow","charcoal"],
 "persian":["white","black","blue","red","cream","chocolate","lilac","silver","golden","smoke","tabby","calico","tortoiseshell"],
 "maine coon":["brown tabby","silver tabby","red","cream","blue","black","white","tortoiseshell","smoke"],
 "british shorthair":["blue","black","white","cream","red","chocolate","lilac","silver tabby","golden"],
 "russian blue":["blue"],
 "bombay":["black"],
 "abyssinian":["ruddy","red","blue","fawn"],
 "sphynx":["black","blue","red","cream","chocolate","lavender","white","tabby","tortoiseshell"],
 "domestic shorthair":["black","blue","white","red","orange","cream","brown tabby","gray tabby","silver tabby","orange tabby","black and white","gray and white","calico","tortoiseshell","torbie","smoke","bi-color"],
 "domestic mediumhair":["black","blue","white","red","orange","cream","brown tabby","gray tabby","silver tabby","orange tabby","black and white","gray and white","calico","tortoiseshell","torbie","smoke","bi-color"],
 "domestic longhair":["black","blue","white","red","orange","cream","brown tabby","gray tabby","silver tabby","orange tabby","black and white","gray and white","calico","tortoiseshell","torbie","smoke","bi-color"]
};
function resetPetColors(){
 petColorOptions.replaceChildren();
 petColorOptions.hidden=true;
 petColorOptions.dataset.unknownSpecies="";
}
function updatePetColorField(){
 const species=petTypeSelect.value;
 const breed=petBreedInput.value.trim().toLowerCase();
 const unknown=petBreedInput.dataset.unknownSpecies==="true";
 if(species==="other" && petTypeOther.value.trim()){
  const variants=["black","white","brown","tan","cream","gray","red","orange","yellow","gold","blue","silver","chocolate","mixed","mostly white","mostly black"];
  const previous=petColorOptions.value;
  petColorOptions.replaceChildren();
  const placeholder=document.createElement("option");
  placeholder.value="";
  placeholder.textContent="color";
  placeholder.disabled=true;
  placeholder.selected=!previous;
  petColorOptions.append(placeholder);
  variants.forEach(color=>{
   const option=document.createElement("option");
   option.value=color;
   option.textContent=color;
   option.selected=previous===color && !!previous;
   petColorOptions.append(option);
  });
  petColorOptions.hidden=false;
  petColorOptions.dataset.unknownSpecies="false";
  return;
 }
 const dogUnknownReady=species!=="dog"||!unknown||!!petDogSize.value;
 const catUnknownReady=species!=="cat"||!unknown||document.getElementById("petCatCoatMenu").hidden;
 const ready=(species==="dog"||species==="cat")&&!!breed&&breed!=="unsure"&&dogUnknownReady&&catUnknownReady;
 if(!ready){petColorOptions.hidden=true;return;}
 const baseVariants=unknown?(species==="dog"?dogColorVariants:catColorVariants):(breedColorVariants[breed]||(species==="dog"?dogColorVariants:catColorVariants));
  const variants=[...baseVariants,...["mostly white","mostly black"].filter(color=>!baseVariants.includes(color))];
 const previous=petColorOptions.value;
 petColorOptions.multiple=false;
 petColorOptions.replaceChildren();
 const placeholder=document.createElement("option");
 placeholder.value="";
 placeholder.textContent="color";
 placeholder.disabled=true;
 placeholder.selected=!previous;
 petColorOptions.append(placeholder);
 variants.forEach(color=>{
  const option=document.createElement("option");
  option.value=color;
  option.textContent=color;
  option.selected=previous===color && !!previous;
  petColorOptions.append(option);
 });
 petColorOptions.hidden=false;
 petColorOptions.dataset.unknownSpecies=unknown?"true":"false";
}
petColorOptions.addEventListener("change",()=>{
 const chosen=petColorOptions.value;
 petColorOptions.setAttribute("aria-label",chosen?("Color selected: "+chosen):"Color");
 updateSectionConfirmations();
});
function finishPetBreedSelection(value) {
 petBreedInput.value=value;
 petBreedInput.dataset.breedChosen="true";
 const breedNext=document.getElementById("petBreedNext");
 if(breedNext?.matches("button.pet-age-confirm")) breedNext.hidden=false;
 const selectedBreed=value.toLowerCase();
 const unknownDog=petTypeSelect.value==="dog" && selectedBreed==="unsure";
 const unknownCat=petTypeSelect.value==="cat" && selectedBreed==="unsure";
 petBreedInput.dataset.unknownSpecies=(unknownDog||unknownCat)?"true":"false";
  resetPetColors();
petBreedTrigger.textContent=value;petBreedTrigger.hidden=false;petBreedTrigger.setAttribute("aria-expanded","false");
 // "unsure" is a completed breed choice: keep the breed text box closed
 // and expose the species-specific follow-up selector below it.
 petBreedEntry.hidden=true;
 petBreedChoice.hidden=true;
 petBreedChoiceMenu.hidden=true;
 petBreedSuggestions.hidden=true;
 petDogSize.hidden=true;
 petDogSize.value="";
 document.getElementById("petDogSizeMenu").hidden=true;
 petDogSize.size=1;
 const sizeMenu=document.getElementById("petDogSizeMenu");
 sizeMenu.value="";
 sizeMenu.hidden=!unknownDog;
 sizeMenu.size=1;
 const coatMenu=document.getElementById("petCatCoatMenu");
 coatMenu.value="";
 coatMenu.hidden=!unknownCat;
 coatMenu.size=1;

 // Reveal the species-specific follow-up as a normal field. Do not focus
 // a native select here: iOS Safari would launch its system picker.
 const followUpMenu=unknownDog?sizeMenu:unknownCat?coatMenu:null;
 if(followUpMenu) followUpMenu.scrollIntoView({block:"nearest",behavior:"smooth"});
 updatePetColorField();
 updateSectionConfirmations();
}
// The visible two-choice menu uses buttons rather than a multi-row native
// select, which iOS Safari otherwise collapses into its own picker UI.
document.querySelectorAll("#petBreedChoiceMenu [data-breed-choice]").forEach(button=>{
 button.addEventListener("click",()=>{
  const choice=button.dataset.breedChoice;
  petBreedChoice.value=choice;
  petBreedChoiceMenu.hidden=true;
  petBreedTrigger.setAttribute("aria-expanded","false");
  if(choice==="unsure"){
   if(petTypeSelect.value==="dog"||petTypeSelect.value==="cat"){
    finishPetBreedSelection(choice);
   } else {
    petBreedEntry.hidden=true;
    petBreedSuggestions.hidden=true;
    petTypeOther.hidden=false;
    confirmPetTypeOther.hidden=true;
    petTypeOther.focus();
   }
   return;
  }
  if(petTypeSelect.value==="other"){
   petBreedEntry.hidden=true;
   petTypeOther.hidden=false;
   confirmPetTypeOther.hidden=true;
   petTypeOther.focus();
   return;
  }
  petBreedInput.dataset.breedChosen="false";
  const breedNext=document.getElementById("petBreedNext");
  if(breedNext) breedNext.hidden=true;
  petBreedEntry.hidden=false;
  petBreedInput.placeholder="start typing…";
  petBreedInput.focus();
 });
});
const dogBreedOptions=[
 ["airedale terrier","Airedale"],["akita","Akita"],["alaskan malamute","Malamute"],["american bulldog","American Bulldog"],["american pit bull terrier","Pit Bull","APBT","Pitbull"],["american staffordshire terrier","AmStaff"],["australian cattle dog","Heeler","Blue Heeler","ACD"],["australian shepherd","Aussie"],["basset hound","Basset"],["beagle","Beagle"],["belgian malinois","Malinois"],["bernese mountain dog","Bernese","Berner"],["bichon frise","Bichon"],["bloodhound","Bloodhound"],["border collie","Border Collie"],["boston terrier","Boston"],["boxer","Boxer"],["boykin spaniel","Boykin"],["brittany","Brittany Spaniel"],["brussels griffon","Brussels"],["bull terrier","Bull Terrier"],["bulldog","English Bulldog"],["bullmastiff","Bullmastiff"],["cane corso","Corso"],["cavalier king charles spaniel","Cavalier","Cav"],["chihuahua","Chi"],["chinese crested","Chinese Crested"],["chow chow","Chow"],["cocker spaniel","Cocker"],["collie","Collie"],["corgi","Pembroke Welsh Corgi","Cardigan Welsh Corgi"],["dachshund","Doxie","Dachsie","Wiener Dog"],["dalmatian","Dal"],["doberman pinscher","Doberman","Dobie"],["english springer spaniel","Springer"],["french bulldog","Frenchie"],["german shepherd dog","German Shepherd","GSD"],["german shorthaired pointer","GSP"],["golden retriever","Golden","Goldie"],["goldendoodle","Golden Doodle"],["great dane","Dane"],["great pyrenees","Pyr"],["havanese","Havanese"],["husky","Siberian Husky"],["irish setter","Irish Setter"],["jack russell terrier","Jack Russell","JRT"],["labrador retriever","Lab","Labrador"],["labradoodle","Lab Doodle"],["maltese","Maltese"],["mastiff","English Mastiff"],["miniature pinscher","Min Pin"],["miniature schnauzer","Mini Schnauzer"],["newfoundland","Newfie"],["papillon","Pap"],["pekingese","Peke"],["pembroke welsh corgi","Corgi"],["pomeranian","Pom"],["poodle","Standard Poodle","Miniature Poodle","Toy Poodle"],["pug","Pug"],["rhodesian ridgeback","Ridgeback"],["rottweiler","Rottie","Rott"],["saint bernard","St Bernard"],["samoyed","Sammy"],["schnauzer","Schnauzer"],["shetland sheepdog","Sheltie"],["shiba inu","Shiba"],["shih tzu","Shih Tzu"],["staffordshire bull terrier","Staffy","Staffie"],["weimaraner","Weim"],["welsh terrier","Welsh Terrier"],["west highland white terrier","Westie"],["whippet","Whippet"],["yorkshire terrier","Yorkie","York"]];
const catBreedOptions=[
 ["abyssinian","Aby"],["american bobtail","Bobtail"],["american shorthair","American Shorthair"],["american wirehair","Wirehair"],["balinese","Balinese"],["bengal","Bengal"],["birman","Birman"],["bombay","Bombay"],["british shorthair","British Shorthair"],["burmese","Burmese"],["chartreux","Chartreux"],["cornish rex","Cornish"],["devon rex","Devon"],["domestic longhair","DLH"],["domestic mediumhair","DMH"],["domestic shorthair","DSH"],["egyptian mau","Mau"],["exotic shorthair","Exotic"],["himalayan","Himalayan"],["maine coon","Maine Coon"],["manx","Manx"],["norwegian forest cat","Norwegian Forest"],["oriental shorthair","Oriental"],["persian","Persian"],["ragdoll","Ragdoll"],["russian blue","Russian Blue"],["savannah","Savannah"],["scottish fold","Scottish Fold"],["siamese","Siamese"],["siberian","Siberian"],["singapura","Singapura"],["sphynx","Sphynx","Hairless"],["tonkinese","Tonkinese"],["turkish angora","Turkish Angora"],["turkish van","Turkish Van"]];
function renderPetBreedSuggestions(){
 const source=petTypeSelect.value==="dog"?dogBreedOptions:catBreedOptions;
 const query=petBreedInput.value.trim().toLowerCase();
 petBreedSuggestions.replaceChildren();
 if(!query){petBreedSuggestions.hidden=true;return;}
 const matches=source.filter(([name,...aliases])=>name.toLowerCase().includes(query)||aliases.some(alias=>alias.toLowerCase().startsWith(query)||alias.toLowerCase().includes(query))).slice(0,8);
 matches.forEach(([name,...aliases])=>{
   const option=document.createElement("button");option.type="button";option.className="pet-breed-option";option.role="option";option.textContent=name;
   option.addEventListener("mousedown",event=>event.preventDefault());
   option.addEventListener("click",()=>{petBreedInput.dispatchEvent(new Event("input",{bubbles:true}));finishPetBreedSelection(name);});
   petBreedSuggestions.append(option);
 });
 petBreedSuggestions.hidden=matches.length===0;
}
function resetPetTypeDependents(){
 petBreedChoice.value="";petBreedChoiceMenu.hidden=true;petBreedTrigger.hidden=true;petBreedTrigger.textContent="breed";petBreedTrigger.setAttribute("aria-expanded","false");
 petBreedEntry.hidden=true;petBreedSuggestions.hidden=true;petBreedInput.value="";petBreedInput.dataset.breedChosen="false";petBreedInput.dataset.unknownSpecies="false";
 const breedNext=document.getElementById("petBreedNext");if(breedNext)breedNext.hidden=true;
 petDogSize.value="";const sizeMenu=document.getElementById("petDogSizeMenu");sizeMenu.value="";sizeMenu.hidden=true;
 const coatMenu=document.getElementById("petCatCoatMenu");coatMenu.value="";coatMenu.hidden=true;petDogSize.hidden=true;
 resetPetColors();petTypeOther.value="";petTypeOther.hidden=true;confirmPetTypeOther.hidden=true;
}
function syncPetTypeChoices(){
 const buttons=[...petTypeChoiceGroup.querySelectorAll("[data-pet-type]")];
 const selected=buttons.find(button=>button.dataset.petType===petTypeSelect.value);
 buttons.forEach((button,index)=>{const active=button===selected;button.setAttribute("aria-checked",String(active));button.tabIndex=active||(!selected&&index===0)?0:-1;});
}
syncPetTypeChoices();
petTypeChoiceGroup.addEventListener("keydown",event=>{
 const buttons=[...petTypeChoiceGroup.querySelectorAll("[data-pet-type]")],current=buttons.indexOf(document.activeElement);let next=-1;
 if(event.key==="ArrowRight"||event.key==="ArrowDown")next=(current+1)%buttons.length;
 else if(event.key==="ArrowLeft"||event.key==="ArrowUp")next=(current-1+buttons.length)%buttons.length;
 else if(event.key==="Home")next=0;else if(event.key==="End")next=buttons.length-1;
 if(next<0)return;event.preventDefault();buttons[next].click();buttons[next].focus();
});
petTypeSelect.addEventListener("change",()=>{
 const selected=petTypeSelect.value;resetPetTypeDependents();syncPetTypeChoices();
 if(selected==="other"){petTypeOther.hidden=false;confirmPetTypeOther.hidden=true;petTypeOther.focus({preventScroll:true});}
 else if(selected==="dog"||selected==="cat"){petBreedTrigger.hidden=false;}
 updateSectionConfirmations();
});
petTypeChoiceGroup.querySelectorAll("[data-pet-type]").forEach(button=>button.addEventListener("click",()=>{
 const selected=button.dataset.petType;if(petTypeSelect.value===selected)return;
 petTypeSelect.value=selected;petTypeSelect.dispatchEvent(new Event("change",{bubbles:true}));
}));
petBreedTrigger.addEventListener("click",()=>{if(petBreedTrigger.hidden)return;const opening=petBreedChoiceMenu.hidden;petBreedChoiceMenu.hidden=!opening;petBreedTrigger.setAttribute("aria-expanded",String(opening));if(opening)petBreedChoiceMenu.scrollIntoView({block:"nearest",behavior:"smooth"});});
document.addEventListener("click",event=>{
 if(!petBreedChoiceMenu.hidden&&!petBreedChoiceMenu.contains(event.target)&&event.target!==petBreedTrigger){petBreedChoiceMenu.hidden=true;petBreedTrigger.setAttribute("aria-expanded","false");}
});
petBreedInput.addEventListener("input",()=>{renderPetBreedSuggestions();updateSectionConfirmations();});
// Size and haircoat selections are finalized only when their adjacent Next button is pressed.
petBreedInput.addEventListener("blur",()=>{if(petBreedInput.value.trim()&&!petBreedEntry.hidden)finishPetBreedSelection(petBreedInput.value.trim());});
petBreedInput.addEventListener("focus",()=>{petBreedInput.placeholder="start typing…";renderPetBreedSuggestions();});
petBreedInput.addEventListener("keydown",event=>{
 if(event.key==="Enter"&&petBreedInput.value.trim()){
   event.preventDefault();
   petBreedSuggestions.hidden=true;
   finishPetBreedSelection(petBreedInput.value.trim());
 } else if(event.key==="Escape") {
   petBreedSuggestions.hidden=true;
 } else if(event.key==="ArrowDown"&&!petBreedSuggestions.hidden) {
   event.preventDefault();
   petBreedSuggestions.querySelector("button")?.focus();
 }
});
petBreedSuggestions.addEventListener("keydown",event=>{
 if(event.key==="Escape"){petBreedSuggestions.hidden=true;petBreedInput.focus();}
});
document.addEventListener("click",event=>{
 if(!petBreedEntry.contains(event.target))petBreedSuggestions.hidden=true;
});

// Section-level confirmation replaces all individual Patient Information and Family Contact confirms.
const petInformationFields = {
  name: document.getElementById("cprPatientPetName"),
  type: document.getElementById("petTypeSelect"),
  dogSize: document.getElementById("petDogSize"),
  otherType: document.getElementById("petTypeOther"),
  breed: document.getElementById("petBreed"),
  ageType: document.getElementById("petAgeType"),
  dob: document.getElementById("petApproxAge"),
  estimate: document.getElementById("petEstimatedAge"),
  gender: document.getElementById("petGender"),
  fixedStatus: document.getElementById("petFixedStatus")
};
const confirmPetInformation = document.getElementById("confirmPetInformation");
const confirmFamilyContact = document.getElementById("confirmFamilyContact");
const familyContactFields = ["familyContactName","familyContactLastName","familyContactPhone","familyContactAddress"].map(id=>document.getElementById(id));
const familyContactEmailField = document.getElementById("familyContactEmail");
const familyContactAddress = document.getElementById("familyContactAddress");
let familyContactAddressAutocomplete = null;
async function initializeFamilyContactAddressAutocomplete() {
  const apiKey = window.FETCHVET_GOOGLE_MAPS_API_KEY;
  if (!apiKey || apiKey === "YOUR_GOOGLE_MAPS_DEMO_KEY") return;
  try {
    const mapsScript = document.createElement("script");
    mapsScript.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(apiKey) + "&v=weekly&loading=async";
    mapsScript.async = true;
    mapsScript.defer = true;
    await new Promise((resolve, reject) => {
      mapsScript.onload = resolve;
      mapsScript.onerror = () => reject(new Error("Google Maps JavaScript API could not be loaded."));
      document.head.appendChild(mapsScript);
    });
    const { PlaceAutocompleteElement } = await google.maps.importLibrary("places");
    const autocomplete = new PlaceAutocompleteElement();
    autocomplete.placeholder = "mailing address";
    autocomplete.includedRegionCodes = ["us"];
    autocomplete.includedPrimaryTypes = ["street_address", "premise", "subpremise"];
    autocomplete.noInputIcon = true;
    autocomplete.noClearButton = true;
    autocomplete.value = familyContactAddress.value;
    autocomplete.addEventListener("gmp-select", async ({ placePrediction }) => {
      try {
        const place = placePrediction.toPlace();
        await place.fetchFields({ fields: ["formattedAddress"] });
        familyContactAddress.value = place.formattedAddress || placePrediction.text.toString();
        familyContactAddress.dispatchEvent(new Event("input", { bubbles: true }));
        familyContactAddress.dispatchEvent(new Event("change", { bubbles: true }));
      } catch (error) {
        console.warn("Could not retrieve the selected mailing address.", error);
      }
    });
    document.getElementById("familyContactAddressControl").appendChild(autocomplete);
    familyContactAddress.hidden = true;
    familyContactAddressAutocomplete = autocomplete;
  } catch (error) {
    console.warn("Google address autocomplete is unavailable; standard address entry remains enabled.", error);
  }
}
void initializeFamilyContactAddressAutocomplete();
const familyContactPronouns = document.getElementById("familyContactPronouns");
const familyContactPronounsOther = document.getElementById("familyContactPronounsOther");
familyContactPronouns.addEventListener("change",()=>{
  familyContactPronounsOther.hidden=familyContactPronouns.value!=="other";
  if(familyContactPronouns.value!=="other") familyContactPronounsOther.value="";
});
familyContactPronouns.addEventListener("change",()=>{ const next=familyContactPronouns.nextElementSibling; if(next?.matches("button.pet-age-confirm")) next.hidden=familyContactPronouns.value==="other"; });
const patientInfoCompleteModal = document.getElementById("patientInfoCompleteModal");
const patientInfoNameCard = document.getElementById("patientInfoNameCard");
const patientInfoCompleteEdit = document.getElementById("patientInfoCompleteEdit");
const patientInfoCompleteConfirm = document.getElementById("patientInfoCompleteConfirm");
let patientInformationConfirmed = false;
let familyContactConfirmed = false;
let cprChoiceConfirmed = false;
let patientInfoCompletionShown = false;
function maybeShowPatientInfoCompletion() {
  if(patientInformationConfirmed && familyContactConfirmed && cprChoiceConfirmed && !patientInfoCompletionShown) {
    patientInfoNameCard.textContent = petInformationFields.name.value.trim();
    patientInfoCompletionShown = true;
    patientInfoCompleteModal.hidden = false;
  }
}

function petInformationComplete() {
  const f=petInformationFields;
  const breed=f.breed.value.trim().toLowerCase();
  const typeComplete=f.type.value==="other"
    ? !!f.otherType.value.trim() && f.otherType.hidden
    : !!breed && f.breed.dataset.breedChosen==="true"
      && (f.type.value!=="dog" || !["unsure"].includes(breed) || !!f.dogSize.value)
      && (f.type.value!=="cat" || !["unsure"].includes(breed) || !!document.getElementById("petCatCoatMenu").hidden);
  const ageComplete=f.ageType.value==="unsure" || (f.ageType.value==="dob"
    ? !!calculatePetAgeFromDob(f.dob.value.trim())
    : f.ageType.value==="estimate" ? !!normalizeEstimatedPetAge(f.estimate.value) : false);
  const genderComplete = ["male","female","unknown"].includes(f.gender.value)
    && (f.gender.value === "unknown" || ["yes","no","unsure"].includes(f.fixedStatus.value));
  return !!(f.name.value.trim() && typeComplete && ageComplete && genderComplete);
}
function familyContactComplete() {
  const requiredComplete=familyContactFields.every(field=>field.value.trim());
  const emailValid=!familyContactEmailField.value.trim() || familyContactEmailField.validity.valid;
  return requiredComplete && emailValid;
}
function updateSectionConfirmations() {
  if(confirmPetInformation) confirmPetInformation.hidden=true;
  familyContactConfirmed=familyContactComplete();
  if(confirmFamilyContact) confirmFamilyContact.hidden=true;
  if(typeof maybeShowPatientInfoCompletion==="function") maybeShowPatientInfoCompletion();
}
document.querySelectorAll("#petInformationSection input,#petInformationSection select,#familyContactSection input").forEach(field=>{
  const invalidateConfirmation=()=>{
    if(field.closest("#petInformationSection")) patientInformationConfirmed=false;
    if(field.closest("#familyContactSection")) familyContactConfirmed=false;
    updateSectionConfirmations();
  };
  field.addEventListener("input",invalidateConfirmation);
  field.addEventListener("change",invalidateConfirmation);
});
confirmPetInformation?.addEventListener("click",()=>{
  if(!petInformationComplete()){updateSectionConfirmations();return;}
  if(petInformationFields.ageType.value==="dob" && petAgeSummary.hidden) document.getElementById("confirmPetDob").click();
  else if(petInformationFields.ageType.value==="estimate" && petAgeSummary.hidden) document.getElementById("confirmPetEstimate").click();
  confirmPetInformation.hidden=true;
  patientInformationConfirmed=true;
  maybeShowPatientInfoCompletion();
});
confirmFamilyContact?.addEventListener("click",()=>{
  if(!familyContactComplete()){updateSectionConfirmations();return;}
  familyContactFields.forEach(field=>{
    field.readOnly=true;
    field.style.color="#43516A";
  });
  familyContactEmailField.readOnly=true;
  familyContactEmailField.style.color="#43516A";
  if(familyContactAddressAutocomplete) familyContactAddressAutocomplete.disabled=true;
   familyContactPronouns.disabled=true;
   familyContactPronouns.style.color="#43516A";
   familyContactPronounsOther.readOnly=true;
   familyContactPronounsOther.style.color="#43516A";
  confirmFamilyContact.hidden=true;
  familyContactConfirmed=true;
  maybeShowPatientInfoCompletion();
});
patientInfoCompleteConfirm?.addEventListener("click",()=>{
  patientInfoCompleteModal.hidden=true;
});
patientInfoCompleteEdit.addEventListener("click",()=>{
  patientInfoCompleteModal.hidden=true;
  patientInformationConfirmed=false;
  familyContactConfirmed=false;
  patientInfoCompletionShown=false;
  familyContactFields.forEach(field=>{field.readOnly=false;field.style.color="";});
  familyContactEmailField.readOnly=false;
  familyContactEmailField.style.color="";
  if(familyContactAddressAutocomplete) familyContactAddressAutocomplete.disabled=false;
   familyContactPronouns.disabled=false;
   familyContactPronouns.style.color="";
   familyContactPronounsOther.readOnly=false;
   familyContactPronounsOther.style.color="";
  confirmPetInformation.hidden=patientInformationConfirmed || !petInformationComplete();
  confirmFamilyContact.hidden=familyContactConfirmed || !familyContactComplete();
  const patientSection=document.getElementById("petInformationSection");
  const familySection=document.getElementById("familyContactSection");
  if(patientSection) patientSection.open=true;
  if(familySection) familySection.open=true;
});

let clientIntakeSubmitted = false;
let clientSubmissionKey = null;
async function submitClientCheckIn() {
  const status = document.getElementById("checkInSubmissionStatus");
  if (clientIntakeSubmitted) return;
  if (!patientInformationConfirmed || !familyContactConfirmed || !cprChoiceConfirmed) {
    status.textContent = "Please complete pet information, family contact, and CPR status before submitting.";
    return;
  }
  const familyPhoneValue=document.getElementById("familyContactPhone").value.trim();
  const familyEmailValue=document.getElementById("familyContactEmail").value.trim();
  const contactMethod = familyPhoneValue ? "phone" : familyEmailValue ? "email" : "in-person";
  const contactValue = familyPhoneValue || familyEmailValue || "in-person";
  const ageType = document.getElementById("petAgeType").value;
  const ageText = ageType === "dob"
    ? document.getElementById("petApproxAge").value.trim()
    : ageType === "estimate"
      ? document.getElementById("petEstimatedAge").value.trim()
      : "unsure";
  const petType = document.getElementById("petTypeSelect").value === "other"
    ? document.getElementById("petTypeOther").value.trim()
    : document.getElementById("petTypeSelect").value;
  const latestCprRecord = cprConsentRecords[cprConsentRecords.length - 1];
  const latestCommunicationConsent = communicationConsentRecords[communicationConsentRecords.length - 1] || null;
  if (!clientSubmissionKey) clientSubmissionKey = crypto.randomUUID();
  const payload = {
    submissionKey: clientSubmissionKey,
    petName: document.getElementById("cprPatientPetName").value.trim(),
    petType,
    breed: document.getElementById("petBreed").value.trim(),
    petSize: document.getElementById("petDogSizeMenu").value || document.getElementById("petDogSize").value,
    petHaircoat: document.getElementById("petCatCoatMenu").value,
    petColor: document.getElementById("petColorOptions").value,
    petGender: document.getElementById("petGender").value,
    petFixedStatus: document.getElementById("petFixedStatus").value,
    vaccinesStatus: window.fetchvetPatientInfoV2?.vaccines || "",
    monthlyPreventives: window.fetchvetPatientInfoV2?.preventives || "",
    medicalConditions: document.getElementById("newMedicalHistory").value.trim(),
    currentMedications: document.getElementById("newMedications").value.trim(),
    ageText,
    familyFirstName: document.getElementById("familyContactName").value.trim(),
    familyLastName: document.getElementById("familyContactLastName").value.trim(),
    familyPhone: document.getElementById("familyContactPhone").value.trim(),
    familyEmail: document.getElementById("familyContactEmail").value.trim(),
    familyPronouns: familyContactPronouns.value === "other" ? familyContactPronounsOther.value.trim() : familyContactPronouns.value,
    mailingAddress: document.getElementById("familyContactAddress").value.trim(),
    contactMethod,
    contactValue,
    cprStatus: cprStatusSelect.value,
    cprRecord: latestCprRecord,
    communicationConsent: latestCommunicationConsent,
    website: document.getElementById("intakeWebsite").value
  };
  checkInReviewConfirm.disabled = true;
  checkInReviewConfirm.textContent = "submitting…";
  status.textContent = "sending your check-in securely…";
  try {
    const response = await fetch("/api/checkins", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin"
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Check-in could not be submitted.");
    clientIntakeSubmitted = true;
    status.textContent = "check-in submitted. your care team has received it.";
    const successMessage = document.getElementById("clientSubmissionSuccess");
    successMessage.textContent = "check-in submitted. your care team has received it.";
    successMessage.hidden = false;
    checkInReviewConfirm.textContent = "checked in";
    checkInReview.hidden = true;
    const petName=payload.petName;
    const clinicName=document.getElementById("adminClinicName")?.textContent?.trim();
    const clinic=clinicName && clinicName!=="not available" ? clinicName : "our team";
    document.getElementById("fetchvetWaitingCopy").textContent=`${petName} is currently waiting to be seen. please let one of our team members know if you or your pet need any assistance while you wait. someone from ${petName}’s care team will come out to assess your pet soon. if ${petName}’s symptoms suddenly change or worsen while you’re waiting, please alert a team member right away.`;
    document.getElementById("fetchvetWaitingMessage").hidden=false;
  } catch (error) {
    status.textContent = error.message || "Check-in could not be submitted. Please ask the front desk for help.";
    checkInReviewConfirm.disabled = false;
    checkInReviewConfirm.textContent = "Submit check-in";
  }
}

const whiteboardModule = document.getElementById("whiteboard");
const whiteboardStatus = document.getElementById("whiteboardStatus");
const whiteboardList = document.getElementById("whiteboardList");
const whiteboardDetail = document.getElementById("whiteboardDetail");
const whiteboardDetailTitle = document.getElementById("whiteboardDetailTitle");
const whiteboardDetailRows = document.getElementById("whiteboardDetailRows");
let whiteboardRefreshTimer = null;
const whiteboardAddPatientForm=document.getElementById("whiteboardAddPatientForm");
const whiteboardAddPatientOpen=document.getElementById("whiteboardAddPatientOpen");
const whiteboardAddPatientMessage=document.getElementById("whiteboardAddPatientMessage");
const whiteboardStatOpen=document.getElementById("whiteboardStatOpen");
const whiteboardStatForm=document.getElementById("whiteboardStatForm");
const whiteboardStatMessage=document.getElementById("whiteboardStatMessage");
whiteboardStatOpen.addEventListener("click",()=>{
  whiteboardStatForm.hidden=!whiteboardStatForm.hidden;
  if(!whiteboardStatForm.hidden){whiteboardAddPatientForm.hidden=true;whiteboardAddPatientOpen.hidden=false;document.getElementById("whiteboardStatName").focus();}
});
document.getElementById("whiteboardStatCancel").addEventListener("click",()=>{
  whiteboardStatForm.reset();whiteboardStatForm.hidden=true;whiteboardStatMessage.textContent="";
});
whiteboardStatForm.addEventListener("submit",async event=>{
  event.preventDefault();
  const petName=document.getElementById("whiteboardStatName").value.trim();
  const petType=document.getElementById("whiteboardStatSpecies").value;
  if(!petName||!["dog","cat","other"].includes(petType)){return;}
  const submit=document.getElementById("whiteboardStatSubmit");submit.disabled=true;whiteboardStatMessage.textContent="opening emergency sheet…";
  try{
    const response=await fetch("/api/whiteboard/checkins",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({petName,petType,stat:true})});
    const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"STAT emergency could not be created.");
    whiteboardStatForm.reset();whiteboardStatForm.hidden=true;whiteboardStatMessage.textContent="";
    await loadWhiteboard();await loadWhiteboardDetail(result.id);
  }catch(error){whiteboardStatMessage.textContent=error.message||"STAT emergency could not be created.";}
  finally{submit.disabled=false;}
});

whiteboardAddPatientOpen.addEventListener("click",()=>{
  whiteboardAddPatientForm.hidden=false;
  whiteboardAddPatientOpen.hidden=true;
  document.getElementById("whiteboardNewPatientName").focus();
});
document.getElementById("whiteboardAddPatientCancel").addEventListener("click",()=>{
  whiteboardAddPatientForm.reset();
  whiteboardAddPatientForm.hidden=true;
  whiteboardAddPatientOpen.hidden=false;
  whiteboardAddPatientMessage.textContent="";
});
whiteboardAddPatientForm.addEventListener("submit",async event=>{
  event.preventDefault();
  const submit=document.getElementById("whiteboardAddPatientSubmit");
  const petName=document.getElementById("whiteboardNewPatientName").value.trim();
  if(!petName){document.getElementById("whiteboardNewPatientName").focus();return;}
  submit.disabled=true;
  whiteboardAddPatientMessage.textContent="creating basic intake…";
  try{
    const response=await fetch("/api/whiteboard/checkins",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({
      petName,
      petType:document.getElementById("whiteboardNewPatientType").value,
      ageText:document.getElementById("whiteboardNewPatientAge").value.trim(),
      presentingConcern:document.getElementById("whiteboardNewPatientConcern").value.trim()
    })});
    const result=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(result.error||"basic intake could not be created.");
    whiteboardAddPatientForm.reset();
    whiteboardAddPatientForm.hidden=true;
    whiteboardAddPatientOpen.hidden=false;
    whiteboardAddPatientMessage.textContent="";
    await loadWhiteboard();
    await loadWhiteboardDetail(result.id);
  }catch(error){whiteboardAddPatientMessage.textContent=error.message||"basic intake could not be created.";}
  finally{submit.disabled=false;}
});
function formatWhiteboardTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "time unavailable" : date.toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
}
async function loadWhiteboard() {
  if (!whiteboardModule.open) return;
  whiteboardStatus.textContent = "loading check-ins…";
  try {
    const response = await fetch("/api/whiteboard/checkins?limit=75", {credentials:"same-origin",cache:"no-store"});
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error("staff sign-in is required to view the whiteboard.");
      if (response.status === 503) throw new Error("whiteboard setup is incomplete. staff access and the database must be connected.");
      throw new Error(result.error || "whiteboard could not be loaded.");
    }
    whiteboardList.replaceChildren();
    const records = Array.isArray(result.checkins) ? result.checkins : [];
    if (!records.length) {
      whiteboardStatus.textContent = "no checked-in patients yet.";
      return;
    }
    records.forEach(record => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "whiteboard-patient";
      button.setAttribute("role", "listitem");
      const name = document.createElement("strong");
      name.textContent = record.pet_name || "unnamed pet";
      const meta = document.createElement("span");
      meta.textContent = [record.pet_type && record.pet_type!=="unknown" ? record.pet_type : "",record.intake_source==="stat" ? "STAT emergency" : record.intake_source==="staff" ? "staff quick entry" : "client intake",record.triage_level && record.triage_level!=="not-assigned" ? record.triage_level+" triage" : "",record.location,record.assigned_dvm,record.pending_orders ? record.pending_orders+" pending orders" : "",formatWhiteboardTime(record.submitted_at),record.patient_status||record.status].filter(Boolean).join(" · ");
      button.append(name, meta);
      button.addEventListener("click", () => loadWhiteboardDetail(record.id));
      whiteboardList.append(button);
    });
    whiteboardStatus.textContent = records.length === 75 ? "showing the 75 most recent active check-ins." : records.length + (records.length === 1 ? " active check-in." : " active check-ins.");
  } catch (error) {
    whiteboardList.replaceChildren();
    whiteboardStatus.textContent = error.message || "whiteboard could not be loaded.";
  }
}
async function loadWhiteboardDetail(id) {
  whiteboardStatus.textContent = "loading patient details…";
  try {
    const response = await fetch("/api/whiteboard/checkins/" + encodeURIComponent(id), {credentials:"same-origin",cache:"no-store"});
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "patient details could not be loaded.");
    const record = result.checkin;
    activeWhiteboardRecord=record;
    whiteboardDetailTitle.textContent = record.pet_name + (record.pet_type && record.pet_type!=="unknown" ? " · " + record.pet_type : "");
    whiteboardDetailRows.replaceChildren();
    const rows = [
      ["Intake",record.intake_source==="staff" ? "staff quick entry" : "client intake"],
      ["Submitted",formatWhiteboardTime(record.submitted_at)],
      ["Breed",record.breed],
      ["Size",record.pet_size],
      ["Haircoat",record.pet_haircoat],
      ["Color",record.pet_color],
      ["Vaccines",record.vaccines_status],
      ["Monthly preventives",record.monthly_preventives],
      ["Medical conditions or recent surgery",record.medical_conditions],
      ["Current medications",record.current_medications],
      ["Age",record.age_text],
      ["Gender",record.pet_gender],
      ["Is your pet fixed?",record.pet_fixed_status],
      ["Family",record.family_first_name + " " + record.family_last_name],
      ["Pronouns",record.family_pronouns],
      ["Family phone",record.family_phone],
      ["Family email",record.family_email],
      ["Mailing address",record.mailing_address],
      ["Check-in method",record.contact_method],
      ["Contact",record.contact_value],
      ["CPR status",record.cpr_status],
      ["CPR decision record",record.cpr_record?.decision],
      ["Communication consent",record.communication_consent?.decision || "not recorded"]
    ];
    rows.forEach(([label,value]) => {
      const term = document.createElement("dt");
      term.textContent = label;
      const detail = document.createElement("dd");
      detail.textContent = value == null || value === "" ? "not provided" : String(value);
      whiteboardDetailRows.append(term,detail);
    });
    whiteboardDetail.hidden = false;
    whiteboardList.hidden = true;
    whiteboardAddPatientOpen.hidden = true;
    whiteboardAddPatientForm.hidden = true;
    await loadClinicalChart(id);
    whiteboardStatus.textContent = "patient details";
  } catch (error) {
    whiteboardStatus.textContent = error.message || "patient details could not be loaded.";
  }
}

let activeClinicalCheckinId="";
let activeClinicalCaseId="";
let activeWhiteboardRecord=null;
async function clinicalRequest(path,method="GET",payload=null) {
  const options={method,credentials:"same-origin",cache:"no-store",headers:{}};
  if(payload!==null){options.headers["content-type"]="application/json";options.body=JSON.stringify(payload);}
  const response=await fetch(path,options);
  const result=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(result.error||"Clinical record request failed.");
  return result;
}
function addClinicalRecord(container,title,meta,detail) {
  const card=document.createElement("article");card.className="clinical-record";
  const head=document.createElement("div");head.className="clinical-record-head";
  const name=document.createElement("strong");name.className="clinical-record-title";name.textContent=title;
  const time=document.createElement("span");time.className="clinical-record-meta";time.textContent=meta||"";
  head.append(name,time);card.append(head);
  if(detail){const text=document.createElement("div");text.className="clinical-record-detail";text.textContent=detail;card.append(text);}
  container.append(card);return card;
}
function renderClinicalOrders(orders) {
  const list=document.getElementById("treatmentOrderList");list.replaceChildren();
  const soapPlan=document.getElementById("soapPlanOrders");if(soapPlan){soapPlan.replaceChildren();if(!orders.length)soapPlan.textContent="no saved orders yet.";}
  if(!orders.length){list.textContent="no treatment orders yet.";return;}
  orders.forEach(order=>{
    const details=[order.dose,order.route,order.frequency,order.due_at?("due "+formatWhiteboardTime(order.due_at)):"",order.instructions].filter(Boolean).join(" · ");
    const card=addClinicalRecord(list,order.name,order.category+" · "+formatWhiteboardTime(order.created_at),details);
    const status=document.createElement("select");status.setAttribute("aria-label","Status for "+order.name);
    [["ordered","ordered"],["due","due"],["in-progress","in progress"],["completed","completed"],["held","held"],["cancelled","cancelled"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;status.append(option);});
    status.value=order.status;status.addEventListener("change",async()=>{status.disabled=true;try{await clinicalRequest("/api/clinical/orders/"+encodeURIComponent(order.id),"PATCH",{status:status.value});await loadClinicalChart(activeClinicalCheckinId);}catch(error){document.getElementById("treatmentOrderMessage").textContent=error.message;status.value=order.status;status.disabled=false;}});
    card.append(status);
    if(soapPlan){const item=document.createElement("div");item.className="soap-plan-order";item.textContent=order.name+" · "+order.category+" · "+order.status;soapPlan.append(item);}
  });
}
function renderClinicalObservations(observations) {
  const list=document.getElementById("clinicalObservationList");list.replaceChildren();
  if(!observations.length){list.textContent="no vitals or clinical notes recorded yet.";return;}
  observations.forEach(item=>addClinicalRecord(list,item.label,item.kind+" · "+formatWhiteboardTime(item.recorded_at),[item.value,item.unit,item.notes].filter(Boolean).join(" · ")));
}
function renderClinicalEvents(events) {
  const list=document.getElementById("clinicalEventList");list.replaceChildren();
  if(!events.length){list.textContent="no activity recorded yet.";return;}
  events.forEach(event=>{
    const item=document.createElement("div");item.className="clinical-event";
    let payload={};try{payload=JSON.parse(event.payload_json||"{}");}catch{}
    const description=event.event_type.replaceAll("_"," ");
    item.textContent=formatWhiteboardTime(event.event_at)+" · "+description+" · "+(event.actor||"staff")+(payload.name?" · "+payload.name:"")+(payload.to?" · "+payload.to:"");
    list.append(item);
  });
}
async function loadClinicalChart(checkinId) {
  activeClinicalCheckinId=checkinId;
  const message=document.getElementById("clinicalCaseMessage");
  message.textContent="loading clinical chart…";
  try {
    let result=await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(checkinId));
    if(!result.clinicalCase){
      await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(checkinId),"POST",{});
      result=await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(checkinId));
    }
    const c=result.clinicalCase;activeClinicalCaseId=c.id;
    document.getElementById("clinicalTriage").value=c.triage_level;
    document.getElementById("clinicalPatientStatus").value=c.patient_status;
    document.getElementById("clinicalLocation").value=c.location||"";
    document.getElementById("clinicalPresentingConcern").value=c.presenting_concern||"";
    document.getElementById("clinicalWeightValue").value=c.weight_value||"";
    document.getElementById("clinicalWeightUnit").value=c.weight_unit||"kg";
    document.getElementById("clinicalAllergies").value=c.allergies||"";
    document.getElementById("clinicalCurrentMedications").value=c.current_medications||"";
    document.getElementById("clinicalMedicalHistory").value=c.medical_history||"";
    document.getElementById("clinicalAssessment").value=c.assessment||"";
    document.getElementById("clinicalPlan").value=c.plan||"";
    document.getElementById("clinicalAssignedDvm").value=c.assigned_dvm||"";
    document.getElementById("clinicalPrimaryCaretaker").value=c.primary_caretaker||"";
    document.getElementById("soapHistory").value=c.presenting_concern||activeWhiteboardRecord?.medical_conditions||"";
    document.getElementById("soapMedicalHistory").value=c.medical_history||activeWhiteboardRecord?.medical_conditions||"";
    document.getElementById("soapMedications").value=c.current_medications||activeWhiteboardRecord?.current_medications||"";
    document.getElementById("soapDiagnosis").value=c.assessment||"";
    document.getElementById("soapWeight").value=c.weight_value||"";
    document.getElementById("soapObjectiveRecords").replaceChildren();
    (result.observations||[]).filter(item=>item.kind==="vital"||item.kind==="exam").forEach(item=>{const row=document.createElement("div");row.className="soap-objective-row";row.textContent=item.label+": "+item.value+(item.unit?" "+item.unit:"");document.getElementById("soapObjectiveRecords").append(row);});
    renderClinicalOrders(result.orders||[]);
    renderClinicalObservations(result.observations||[]);
    renderClinicalEvents(result.events||[]);
    message.textContent="chart saved · updated "+formatWhiteboardTime(c.updated_at);
  } catch(error) { message.textContent=error.message||"clinical chart could not be loaded."; }
}
document.getElementById("clinicalCaseForm").addEventListener("submit",async event=>{
  event.preventDefault();const message=document.getElementById("clinicalCaseMessage");
  const button=event.currentTarget.querySelector('button[type="submit"]');button.disabled=true;message.textContent="saving chart…";
  try {
    await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCheckinId),"POST",{
      triageLevel:document.getElementById("clinicalTriage").value,
      patientStatus:document.getElementById("clinicalPatientStatus").value,
      location:document.getElementById("clinicalLocation").value,
      presentingConcern:document.getElementById("clinicalPresentingConcern").value,
      weightValue:document.getElementById("clinicalWeightValue").value,
      weightUnit:document.getElementById("clinicalWeightUnit").value,
      allergies:document.getElementById("clinicalAllergies").value,
      currentMedications:document.getElementById("clinicalCurrentMedications").value,
      medicalHistory:document.getElementById("clinicalMedicalHistory").value,
      assessment:document.getElementById("clinicalAssessment").value,
      plan:document.getElementById("clinicalPlan").value,
      assignedDvm:document.getElementById("clinicalAssignedDvm").value,
      primaryCaretaker:document.getElementById("clinicalPrimaryCaretaker").value
    });
    message.textContent="clinical chart saved.";
    loadClinicalChart(activeClinicalCheckinId);loadWhiteboard();
  } catch(error){message.textContent=error.message||"clinical chart could not be saved.";}
  finally{button.disabled=false;}
});
document.getElementById("treatmentOrderForm").addEventListener("submit",async event=>{
  event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),message=document.getElementById("treatmentOrderMessage");
  button.disabled=true;message.textContent="saving order…";
  try{
    const dueValue=document.getElementById("treatmentDueAt").value;
    await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCaseId)+"/orders","POST",{
      category:document.getElementById("treatmentCategory").value,
      name:document.getElementById("treatmentName").value,
      dose:document.getElementById("treatmentDose").value,
      route:document.getElementById("treatmentRoute").value,
      frequency:document.getElementById("treatmentFrequency").value,
      dueAt:dueValue?new Date(dueValue).toISOString():"",
      instructions:document.getElementById("treatmentInstructions").value
    });
    form.reset();message.textContent="order added to treatment sheet.";await loadClinicalChart(activeClinicalCheckinId);
  }catch(error){message.textContent=error.message||"order could not be saved.";}
  finally{button.disabled=false;}
});
document.getElementById("clinicalObservationForm").addEventListener("submit",async event=>{
  event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),message=document.getElementById("clinicalObservationMessage");
  button.disabled=true;message.textContent="saving observation…";
  try{
    await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCaseId)+"/observations","POST",{
      kind:document.getElementById("clinicalObservationKind").value,
      label:document.getElementById("clinicalObservationLabel").value,
      value:document.getElementById("clinicalObservationValue").value,
      unit:document.getElementById("clinicalObservationUnit").value,
      notes:document.getElementById("clinicalObservationNotes").value
    });
    form.reset();message.textContent="observation saved.";await loadClinicalChart(activeClinicalCheckinId);
  }catch(error){message.textContent=error.message||"observation could not be saved.";}
  finally{button.disabled=false;}
});


/* SOAP and treatment-sheet workflow */
function saveClinicalField(payload,messageId){
 const message=document.getElementById(messageId);return clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCheckinId),"POST",payload).then(()=>{if(message)message.textContent="saved.";return loadClinicalChart(activeClinicalCheckinId);});
}
document.getElementById("soapAddPe")?.addEventListener("click",()=>{document.getElementById("soapPeEditor").hidden=!document.getElementById("soapPeEditor").hidden;});
document.getElementById("soapSaveHistory")?.addEventListener("click",async()=>{try{await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCheckinId),"POST",{presentingConcern:document.getElementById("soapHistory").value,medicalHistory:document.getElementById("soapMedicalHistory").value,currentMedications:document.getElementById("soapMedications").value});await loadClinicalChart(activeClinicalCheckinId);}catch(e){document.getElementById("clinicalCaseMessage").textContent=e.message;}});
document.getElementById("soapSavePe")?.addEventListener("click",async()=>{
 const value=document.getElementById("soapPeNotes").value.trim();if(!value)return;
 try{await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCaseId)+"/observations","POST",{kind:"exam",label:"physical examination",value,notes:"SOAP · S"});document.getElementById("soapPeNotes").value="";document.getElementById("soapPeEditor").hidden=true;await loadClinicalChart(activeClinicalCheckinId);}catch(e){document.getElementById("clinicalObservationMessage").textContent=e.message;}
});
document.getElementById("soapSaveVitals")?.addEventListener("click",async()=>{
 const entries=[["weight", "soapWeight","", "vital"],["temperature","soapTemperature","°C","vital"],["pulse","soapPulse","bpm","vital"],["respiratory rate","soapRespiration","/min","vital"],["CRT","soapCrt","sec","vital"],["MM color","soapMmColor","","vital"]];
 const message=document.getElementById("soapVitalsMessage");message.textContent="saving…";
 try{const weight=document.getElementById("soapWeight").value.trim();if(weight)await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCheckinId),"POST",{weightValue:weight,weightUnit:document.getElementById("clinicalWeightUnit").value});for(const [label,id,unit,kind] of entries){const value=document.getElementById(id).value.trim();if(value)await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCaseId)+"/observations","POST",{kind,label,value,unit});}message.textContent="objective findings saved.";await loadClinicalChart(activeClinicalCheckinId);}catch(e){message.textContent=e.message;}
});
document.getElementById("soapSaveDiagnosis")?.addEventListener("click",async()=>{
 const value=document.getElementById("soapDiagnosis").value.trim();try{await saveClinicalField({assessment:value},"clinicalCaseMessage");}catch(e){document.getElementById("clinicalCaseMessage").textContent=e.message;}
});
function renderTreatmentSheet(orders){
 const grid=document.getElementById("treatmentSheetGrid");if(!grid)return;
 const columns=["order / task","now","+1 hr","+2 hr","+4 hr","+6 hr","overnight",...(window.fetchvetTreatmentColumns||[])];
 grid.replaceChildren();grid.style.setProperty("--treatment-columns",String(columns.length-1));
 columns.forEach((column,index)=>{const cell=document.createElement("div");cell.className=index===0?"treatment-grid-head treatment-grid-sticky":"treatment-grid-head";cell.textContent=column;grid.append(cell);});
 orders.forEach(order=>{const label=document.createElement("div");label.className="treatment-order-label treatment-grid-sticky";label.textContent=order.name+" · "+order.category;grid.append(label);for(let c=1;c<columns.length;c++){const cell=document.createElement("div");cell.className="treatment-grid-cell";if(order.due_at&&c===1)cell.textContent=formatWhiteboardTime(order.due_at);else if(!order.due_at&&c===1&&order.status!=="completed")cell.textContent=order.status;grid.append(cell);}});
}
document.getElementById("beginTreatmentButton")?.addEventListener("click",async()=>{
 const chart=document.querySelector("#whiteboardDetail .clinical-chart");const page=document.getElementById("treatmentSheetPage");
 chart.hidden=true;page.hidden=false;
 const r=await clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCheckinId));
 const c=r.clinicalCase||{};const p=r.checkin||activeWhiteboardRecord||{};
 const name=p.pet_name||"patient";
 const patientCard=document.getElementById("treatmentPatientCard");patientCard.replaceChildren();
 const identity=document.createElement("strong");identity.className="treatment-patient-name";identity.textContent=name;patientCard.append(identity);
 const details=[p.age_text,p.pet_gender,p.pet_fixed_status,p.breed,p.pet_color?(p.pet_color+" coat"):"",c.weight_value?(c.weight_value+" "+c.weight_unit):"",p.cpr_status==="DNR"?"DNR":p.cpr_status].filter(Boolean);
 details.forEach(value=>{const chip=document.createElement("span");chip.className="treatment-patient-chip"+(value==="DNR"?" is-dnr":"");chip.textContent=value;patientCard.append(chip);});
 renderTreatmentSheet(r.orders||[]);
});
document.getElementById("treatmentSheetBack")?.addEventListener("click",()=>{document.getElementById("treatmentSheetPage").hidden=true;document.querySelector("#whiteboardDetail .clinical-chart").hidden=false;});
document.getElementById("treatmentAddColumn")?.addEventListener("click",()=>{const input=document.getElementById("treatmentCustomColumn");const value=input.value.trim();if(!value)return;window.fetchvetTreatmentColumns=window.fetchvetTreatmentColumns||[];if(!window.fetchvetTreatmentColumns.includes(value))window.fetchvetTreatmentColumns.push(value);input.value="";clinicalRequest("/api/clinical/cases/"+encodeURIComponent(activeClinicalCheckinId)).then(r=>renderTreatmentSheet(r.orders||[]));});
document.getElementById("whiteboardDeletePatient")?.addEventListener("click",async()=>{
 if(!activeClinicalCheckinId||!window.confirm("Delete this patient and all associated clinical records? This cannot be undone."))return;
 const button=document.getElementById("whiteboardDeletePatient");button.disabled=true;
 try{await clinicalRequest("/api/whiteboard/checkins/"+encodeURIComponent(activeClinicalCheckinId),"DELETE");activeClinicalCheckinId="";activeClinicalCaseId="";activeWhiteboardRecord=null;document.getElementById("treatmentSheetPage").hidden=true;document.querySelector("#whiteboardDetail .clinical-chart").hidden=false;whiteboardDetail.hidden=true;whiteboardList.hidden=false;await loadWhiteboard();}catch(e){whiteboardStatus.textContent=e.message;button.disabled=false;}
});

document.getElementById("whiteboardDetailBack").addEventListener("click", () => {
  whiteboardDetail.hidden = true;
  whiteboardList.hidden = false;
  whiteboardAddPatientOpen.hidden = false;
  loadWhiteboard();
});
document.getElementById("whiteboardRefresh").addEventListener("click", loadWhiteboard);
whiteboardModule.addEventListener("toggle", () => {
  if (whiteboardModule.open) {
    loadWhiteboard();
    if (whiteboardRefreshTimer) window.clearInterval(whiteboardRefreshTimer);
    whiteboardRefreshTimer = window.setInterval(loadWhiteboard, 15000);
  } else if (whiteboardRefreshTimer) {
    window.clearInterval(whiteboardRefreshTimer);
    whiteboardRefreshTimer = null;
    whiteboardDetail.hidden = true;
    whiteboardList.hidden = false;
  }
});


/* Patient information: selections require a second tap to confirm; free text commits on Enter. */
(()=>{
 const root=document.getElementById("newPatientIntake");if(!root)return;
 const fields=[...root.querySelectorAll(".new-intake-field")];
 root.addEventListener("click",event=>{
  const button=event.target.closest(".new-intake-options button");if(!button||!root.contains(button))return;
  if(button.getAttribute("aria-pressed")==="true"){button.removeAttribute("aria-pressed");button.classList.remove("is-pending-choice");}else{event.stopImmediatePropagation();event.preventDefault();button.closest(".new-intake-options").querySelectorAll("button").forEach(option=>{option.setAttribute("aria-pressed","false");option.classList.remove("is-pending-choice");});button.setAttribute("aria-pressed","true");button.classList.add("is-pending-choice");return;}
 },true);

 const values={name:"",age:"",ageType:"",type:"",kind:"",breed:"",size:"",coat:"",color:"",vaccines:"",preventives:"",history:"",historyDetail:"",medications:"",medicationsDetail:"",cpr:""};
 window.fetchvetPatientInfoV2=values;
 const legacy=(id,value)=>{const el=document.getElementById(id);if(el)el.value=value;};
 const show=(field,value)=>{field.querySelector(".new-intake-editor").hidden=true;const trigger=field.querySelector(".new-intake-trigger");trigger.textContent=value;trigger.classList.add("is-complete");field.dataset.confirmed="true";};
 const open=field=>{const editor=field.querySelector(".new-intake-editor");if(!editor.hidden){editor.hidden=true;return false;}fields.forEach(other=>{if(other!==field)other.querySelector(".new-intake-editor").hidden=true;});editor.hidden=false;if(field.dataset.field==="history"||field.dataset.field==="medications"){const detail=field.querySelector(".new-intake-detail");if(detail)detail.hidden=true;}return true;};
 const commit=(field,display,stored=display)=>{
  const key=field.dataset.field;if(!String(display??"").trim())return false;
  if(key==="name"){values.name=stored;legacy("cprPatientPetName",stored);}
  if(key==="age"){values.age=stored;legacy("petAgeType",values.ageType);if(values.ageType==="dob"){legacy("petApproxAge",dob.value.trim());const calculated=calculatePetAgeFromDob(dob.value.trim());const ageOutput=document.getElementById("petCalculatedAge");if(ageOutput)ageOutput.textContent=calculated||"";}else legacy("petEstimatedAge",stored);}
  if(key==="type"){values.type=stored;const s=document.getElementById("petTypeSelect");if(![...s.options].some(o=>o.value===stored)){const o=new Option(stored,stored);s.add(o);}legacy("petTypeSelect",stored);}
  if(key==="kind"){values.kind=stored;legacy("petBreed",values.breed||(stored==="unsure"?"unknown":stored));const b=document.getElementById("petBreed");b.dataset.breedChosen="true";legacy("petDogSizeMenu",values.size);legacy("petCatCoatMenu",values.coat);}
  if(key==="color"){values.color=stored;const s=document.getElementById("petColorOptions");if(s&&!Array.from(s.options).some(o=>o.value===stored))s.add(new Option(stored,stored));legacy("petColorOptions",stored);}
  if(key==="vaccines"){values.vaccines=stored;legacy("petVaccines",stored);}
  if(key==="preventives"){values.preventives=stored;legacy("petPreventives",stored);}
  if(key==="history"){values.history=display;values.historyDetail=stored;legacy("clinicalMedicalHistory",stored);}
  if(key==="medications"){values.medications=display;values.medicationsDetail=stored;legacy("clinicalCurrentMedications",stored);}
  if(key==="cpr"){values.cpr=stored;legacy("cprStatusSelect",stored);cprChoiceConfirmed=true;patientInformationConfirmed=true;}
  show(field,display);
  if(key!=="cpr"&&typeof petInformationComplete==="function")patientInformationConfirmed=petInformationComplete();
  updateSectionConfirmations();
  return true;
 };
 fields.forEach(field=>field.querySelector(".new-intake-trigger").addEventListener("click",()=>{const opened=open(field);if(!opened)return;if(field.dataset.field==="age"){age.querySelector(".new-intake-options").hidden=false;dob.hidden=true;estimate.hidden=true;dob.closest(".new-intake-text-row").hidden=true;estimate.closest(".new-intake-text-row").hidden=true;dobAgeOutput.textContent="";}if(field.dataset.field==="kind"){kind.querySelector(".new-intake-options").hidden=false;breedArea.hidden=true;follow.hidden=true;suggestions.hidden=true;}}));
 const onEnter=(input,field,getValue=()=>input.value)=>{
  if(!input)return;
  const row=document.createElement("div");row.className="new-intake-text-row";input.parentNode.insertBefore(row,input);row.append(input);
  const send=()=>{const value=getValue();if(!value)return;if(field.dataset.field==="kind"&&values.kind==="breed"){suggestions.hidden=true;finishBreed(value);input.blur();return;}if(commit(field,value)){if(field.dataset.field==="kind")suggestions.hidden=true;input.blur();}};
  input.addEventListener("keydown",event=>{if(event.key!=="Enter")return;event.preventDefault();send();});
 };
 const name=document.getElementById("newPetName");onEnter(name,fields[0]);fields[0].querySelector(".new-intake-trigger").addEventListener("click",()=>name.focus());
 const age=fields[1],dob=document.getElementById("newAgeDobInput"),estimate=document.getElementById("newAgeEstimateInput"),dobAgeOutput=document.getElementById("newAgeCalculatedOutput");
 let dobRow,estimateRow,activeAgeInput;
 dob.addEventListener("input",()=>{dob.value=formatPetBirthDate(dob.value);const calculated=calculatePetAgeFromDob(dob.value.trim());dobAgeOutput.textContent=calculated||"";});
 onEnter(dob,age,()=>{const raw=dob.value.trim(),calculated=calculatePetAgeFromDob(raw);if(!calculated){dob.setCustomValidity("Please enter a valid date of birth.");dob.reportValidity();dob.setCustomValidity("");return "";}return calculated;});
 onEnter(estimate,age,()=>{const raw=estimate.value.trim(),normalized=normalizeEstimatedPetAge(raw);if(!normalized){estimate.setCustomValidity("Please enter an estimated age, such as 8 years 6 months.");estimate.reportValidity();estimate.setCustomValidity("");return "";}return raw;});
 dobRow=dob.closest(".new-intake-text-row");estimateRow=estimate.closest(".new-intake-text-row");
 dobRow.querySelector(".new-intake-submit")?.remove();estimateRow.querySelector(".new-intake-submit")?.remove();
 dobRow.hidden=true;estimateRow.hidden=true;
 age.querySelectorAll("[data-age-mode]").forEach(b=>b.addEventListener("click",()=>{
  values.ageType=b.dataset.ageMode;activeAgeInput=values.ageType==="dob"?dob:estimate;age.querySelector(".new-intake-options").hidden=true;dob.hidden=values.ageType!=="dob";estimate.hidden=values.ageType!=="estimate";dobRow.hidden=values.ageType!=="dob";estimateRow.hidden=values.ageType!=="estimate";dob.value="";estimate.value="";dobAgeOutput.textContent="";
  activeAgeInput.focus();
 }));
 const type=fields[2],other=document.getElementById("newOtherAnimal");
 type.querySelectorAll("[data-value]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.value==="other"){other.hidden=false;other.value="";other.focus();}else commit(type,b.dataset.value);}));
 onEnter(other,type,()=>other.value.trim().toLowerCase());
 const kind=fields[3],breedArea=document.getElementById("newBreedArea"),follow=document.getElementById("newKindFollowup"),breed=document.getElementById("newBreedInput"),suggestions=document.getElementById("newBreedSuggestions");
 const breeds={dog:["Labrador Retriever","Golden Retriever","German Shepherd Dog","Poodle","French Bulldog","Beagle","Rottweiler","Dachshund","German Shorthaired Pointer","Australian Shepherd","Border Collie","Yorkshire Terrier","Boxer","Husky","Chihuahua","Corgi","Shih Tzu","Doberman Pinscher","Great Dane","Maltese"],cat:["Domestic Shorthair","Domestic Mediumhair","Domestic Longhair","Siamese","Ragdoll","Maine Coon","Persian","Bengal","Sphynx","British Shorthair","Abyssinian","Scottish Fold","Russian Blue","Birman","Oriental Shorthair"],rabbit:["Holland Lop","Mini Lop","Netherland Dwarf","Lionhead","Rex","Mini Rex","Dutch"],bird:["African Grey","Budgerigar","Cockatiel","Cockatoo","Conure","Macaw","Canary"],"guinea pig":["American","Abyssinian","Peruvian","Silkie","Teddy"],reptile:["Bearded Dragon","Leopard Gecko","Ball Python","Corn Snake","Iguana"],amphibian:["Axolotl","Pacman Frog","Newt"]};
 const finishBreed=value=>{values.breed=value;commit(kindField,value,value);};
 const kindField=kind;
 kind.querySelectorAll("[data-kind]").forEach(b=>b.addEventListener("click",()=>{
  values.kind=b.dataset.kind;kind.querySelector(".new-intake-options").hidden=true;breedArea.hidden=values.kind!=="breed";follow.hidden=values.kind!=="unsure";
  if(values.kind==="breed"){breed.focus();return;}
  if(values.type==="dog"||values.type==="cat"){
   follow.replaceChildren();
    const choices=values.type==="dog"
     ? [["x-small","my dog is under 10 pounds"],["small","my dog is between 10 to 30 pounds"],["medium","my dog is between 30 to 60 pounds"],["large","my dog is between 60 to 100 pounds"],["x-large","my dog is over 100 pounds"]]
     : [["short hair","my cat has short hair"],["medium hair","my cat has medium hair"],["long hair","my cat has long hair"]];
    choices.forEach(([v,label])=>{const choice=document.createElement("button");choice.type="button";choice.textContent=label;choice.addEventListener("click",()=>{values.size=values.type==="dog"?v:"";values.coat=values.type==="cat"?v:"";const value=values.type==="cat"?(v==="short hair"?"domestic shorthair":v==="medium hair"?"domestic mediumhair":"domestic longhair"):v+" mix";commit(kind,value,value);});follow.append(choice);});
  }else commit(kind,"unsure","unsure");
 }));
 breed.addEventListener("input",()=>{const q=breed.value.toLowerCase().trim();suggestions.replaceChildren();(breeds[values.type]||[]).filter(v=>v.toLowerCase().includes(q)).slice(0,7).forEach(v=>{const option=document.createElement("button");option.type="button";option.textContent=v;option.addEventListener("click",()=>{breed.value=v;suggestions.hidden=true;finishBreed(v);});suggestions.append(option);});suggestions.hidden=!q||!suggestions.childElementCount;});
 onEnter(breed,kind,()=>breed.value.trim());
 const color=fields[4],colorSelect=document.getElementById("newPetColor");
 color.querySelector(".new-intake-trigger").addEventListener("click",()=>{const options={dog:["black","blue","brown","chocolate","cream","fawn","gold","gray","liver","red","rust","sable","silver","tan","white","brindle","merle"],cat:["black","blue","brown","chocolate","cream","gray","orange","red","silver","white","tabby","tortoiseshell","calico"],other:["black","white","brown","tan","cream","gray","red","orange","yellow","gold","blue","silver","mixed"]};colorSelect.replaceChildren(new Option("choose color",""));(options[values.type]||options.other).forEach(v=>colorSelect.add(new Option(v,v)));});
 colorSelect.addEventListener("change",()=>commit(color,colorSelect.value));
 [fields[5],fields[6]].forEach(field=>field.querySelectorAll("[data-value]").forEach(b=>b.addEventListener("click",()=>commit(field,b.textContent.trim(),b.dataset.value))));
 const history=document.getElementById("newMedicalHistory"),medications=document.getElementById("newMedications");
 const historyField=fields[7],medicationField=fields[8];
 const attachDetail=(input,field,key,placeholderValue)=>{
  const detail=field.querySelector(".new-intake-detail"),count=field.querySelector("[data-count-for]");
  const row=document.createElement("div");row.className="new-intake-text-row";input.parentNode.insertBefore(row,input);row.append(input);
  input.addEventListener("input",()=>{if(count)count.textContent=input.value.length+" / "+input.maxLength;});
  const save=()=>{const detailText=input.value.trim();if(!detailText)return;const answer=key==="history"?"yes, my pet has important medical history":"yes, my pet is on current medications";commit(field,answer,detailText);};
  input.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();save();}});
  field.querySelectorAll("[data-"+(key==="history"?"history":"medications")+"]").forEach(button=>button.addEventListener("click",()=>{
   const choice=button.dataset[key];
   if(choice==="yes"){detail.hidden=false;input.focus();return;}
   detail.hidden=true;input.value="";if(count)count.textContent="0 / "+input.maxLength;
   const answer=button.textContent.trim();commit(field,answer,answer);
  }));
 };
 attachDetail(history,historyField,"history","");
 attachDetail(medications,medicationField,"medications","");
 const cpr=fields[9],modal=document.createElement("div");modal.className="new-cpr-modal";modal.hidden=true;modal.innerHTML='<div class="new-cpr-card" role="dialog" aria-modal="true"><div class="new-cpr-copy"></div><div class="new-cpr-actions"></div></div>';document.body.append(modal);
 const copy=modal.querySelector(".new-cpr-copy"),actions=modal.querySelector(".new-cpr-actions");
 const explain="if your pet suffers from cardiac or respiratory arrest, meaning their heart stops or they are no longer breathing on their own, do you want us to begin life-saving measures by administering CPR?\n\nCPR, or cardiopulmonary resuscitation, is performed when your pet has died. it is an attempt to re-start their heart and breathing. it requires forceful compressions on your pet’s chest, along with quick access to their airway and blood vessels.\n\nall of these actions can cause traumatic injuries that your pet may not recover from. most pets who successfully respond to CPR require additional nursing care for days to weeks. they may not have or regain the ability to see, stand, eat, drink, or walk, and they may develop organ damage.\nyou can change your response at any time by updating one of your pet’s care team members.";
 const noCopy="you have made your pet DNR, or do not resuscitate. this means we will not begin CPR. your veterinarian will inform you right away if your pet is showing any signs of life-threatening illness, then they will review your pet’s recommended next steps with you.";
 const yesCopy="by choosing yes, you agree that you understand the risks of CPR. you also agree that the veterinarian in charge of your pet’s care has the right to deny or end life-saving interventions as they see fit. your pet’s care team will begin CPR, then your veterinarian will talk you through the next recommended steps.";
 const unsureCopy="no problem. ask someone from your pet care team to answer any questions or concerns you may have.";
 const close=()=>{modal.hidden=true;};
 const showModal=(text,buttons)=>{copy.textContent=text;actions.replaceChildren();buttons.forEach(([label,fn])=>{const button=document.createElement("button");button.type="button";button.textContent=label;button.addEventListener("click",fn);actions.append(button);});modal.hidden=false;};
 cpr.querySelectorAll("[data-cpr]").forEach(b=>b.addEventListener("click",()=>{
  const v=b.dataset.cpr;
  if(v==="explain"){showModal(explain,[["i understand.",close]]);return;}
  if(v==="yes"){showModal(yesCopy,[["yes, i agree",()=>{commit(cpr,"yes, CPR","yes");saveCprPatientRecord("yes","client_modal_confirmation");close();}],["no, i’m unsure",()=>{commit(cpr,"i’m not sure","unsure");saveCprPatientRecord("unsure","client_unsure_selection");close();showModal(unsureCopy,[["i understand.",close]]);}]]);return;}
  if(v==="unsure"){commit(cpr,"i’m not sure","unsure");saveCprPatientRecord("unsure","client_unsure_selection");showModal(unsureCopy,[["i understand.",close]]);return;}
  commit(cpr,"no, DNR","no");saveCprPatientRecord("DNR","client_modal_selection");showModal(noCopy,[["i understand.",close]]);
 }));
 const old=document.getElementById("cprStatusSection");if(old)old.hidden=true;
})();
updateSectionConfirmations();
/* All native choice menus use the same two-tap select-then-confirm behavior. */
document.querySelectorAll("select.text-input").forEach(select=>{select.dataset.confirmedValue=select.value;});
document.addEventListener("change",event=>{
 const select=event.target;
 if(!(select instanceof HTMLSelectElement)||!select.matches("select.text-input")||select.closest("[hidden]"))return;
 const chosen=select.value;
 const pending=select.dataset.pendingValue;
 if(pending===chosen){
  select.dataset.confirmedValue=chosen;delete select.dataset.pendingValue;select.removeAttribute("data-choice-pending");return;
 }
 select.dataset.pendingValue=chosen;
 select.value=select.dataset.confirmedValue??"";
 select.setAttribute("data-choice-pending","true");
 event.stopImmediatePropagation();
},true);

