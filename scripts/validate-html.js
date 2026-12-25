const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const publicDir = path.join(__dirname, "..", "public");
const html = fs.readFileSync(path.join(publicDir, "index.html"), "utf8");
const appJs = fs.readFileSync(path.join(publicDir, "app.js"), "utf8");
const css = fs.readFileSync(path.join(publicDir, "styles.css"), "utf8");
const source = [html, appJs, css].join("\n");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function balancedCss(input) {
  let depth = 0;
  let quote = "";
  let comment = false;
  let escaped = false;
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];
    if (comment) {
      if (char === "*" && next === "/") { comment = false; i += 1; }
      continue;
    }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (char === "\\") { escaped = true; continue; }
      if (char === quote) quote = "";
      continue;
    }
    if (char === "/" && next === "*") { comment = true; i += 1; continue; }
    if (char === "'" || char === '"') { quote = char; continue; }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0 && !quote && !comment;
}

assert(fs.existsSync(path.join(publicDir, "app.js")), "Application JavaScript asset is missing.");
assert(fs.existsSync(path.join(publicDir, "styles.css")), "Application stylesheet is missing.");
assert(/<link\b[^>]*href=["']\/styles\.css["']/i.test(html), "External application stylesheet is not linked.");
assert(/<script\b[^>]*src=["']\/app\.js["'][^>]*><\/script>/i.test(html), "External application JavaScript is not linked.");
assert(!/<style\b/i.test(html), "Inline CSS must remain outside the HTML document.");
assert(!/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(html), "Inline JavaScript must remain outside the HTML document.");
assert(!/\son[a-z]+\s*=/i.test(html), "Inline event-handler attributes are not allowed.");

assert(html.includes('id="petBreedChoiceMenu"'), "Custom Breed choice menu is missing.");
assert(html.includes('data-breed-choice="select"') && html.includes('data-breed-choice="unsure"') && !html.includes('data-breed-choice="other"'), "Breed choices are incomplete.");
assert(html.includes('id="petTypeChoiceGroup"') && html.includes('role="radiogroup"'), "Direct pet-type choice group is missing.");
assert((html.match(/class="pet-type-choice"/g) || []).length === 3, "Pet type must offer exactly three direct choices.");
assert(html.includes('data-pet-type="dog"') && html.includes('data-pet-type="cat"') && html.includes('data-pet-type="other"'), "Dog, Cat, and Other direct choices are required.");
assert(html.includes('id="petBreedTrigger"') && appJs.includes('petBreedTrigger.addEventListener("click"'), "Breed trigger is missing or unwired.");
assert(css.includes('.pet-type-choice[aria-checked="true"]'), "Selected pet type needs a clear visual state.");
assert(css.includes('height:48px;min-height:48px'), "Pet type choices must match the standard 48px field height.");
assert(appJs.includes('if(choice==="unsure")'), "Breed select and unsure choices must be handled.");
assert(appJs.includes('const followUpMenu=unknownDog?sizeMenu:unknownCat?coatMenu:null;'), "Unknown dog/cat must select the species-specific follow-up menu.");
assert(appJs.includes('if(followUpMenu) followUpMenu.scrollIntoView({block:"nearest",behavior:"smooth"});'), "Unknown dog/cat follow-up must be brought into view without invoking the native picker.");
assert(html.includes('id="petDogSizeMenu"') && html.includes('id="petCatCoatMenu"'), "Dog Size and Cat Haircoat controls must exist.");
assert(html.includes('id="petGender"') && html.includes('id="petFixedStatus"'), "Gender and fixed-status fields must be present.");
assert(appJs.includes('["yes","yes, he is neutered"]') && appJs.includes('["no","no, he’s intact"]'), "Male reproductive status options are required.");
assert(appJs.includes('["yes","yes, she is spayed"]') && appJs.includes('["no","no, she’s intact"]'), "Female reproductive status options are required.");
assert(!/\<button\b[^>]*>\s*(?:next|confirm)\s*<\/button>/i.test(html), "Next and Confirm buttons must not exist in the client interface.");
assert(!appJs.includes('next.textContent = "next"') && !appJs.includes('confirm.textContent="confirm"'), "Application code must not create Next or Confirm buttons.");
assert(appJs.includes('event.key==="Enter"') && appJs.includes('selections require a second tap to confirm; free text commits on Enter'), "Patient information must commit on Enter or immediately after a selection.");
assert(!appJs.includes("autoOpenNextTypeMenu"), "Selection menus must not auto-open after another choice.");
assert(appJs.includes("const communicationConsentRecords = [];") && appJs.includes("const cprConsentRecords = [];"), "Consent and CPR decisions must be staged before the final server submission.");
assert(!appJs.includes("fetchvet.communicationConsent.v1") && !appJs.includes("fetchvet.cprConsent.v1"), "Client and patient consent records must not be persisted to localStorage.");

try { new vm.Script(appJs, { filename: "public/app.js" }); }
catch (error) { throw new Error("Application JavaScript syntax error: " + error.message); }
assert(balancedCss(css), "Application stylesheet has unbalanced CSS.");

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
assert(duplicateIds.length === 0, "Duplicate HTML IDs: " + duplicateIds.join(", "));
const idSet = new Set(ids);
const dynamicIds = new Set(["petBreedNext","setupCode","setupCodeField","setupClinicName","setupClinicEmail","setupUsername","setupPassword"]);
const missingElementRefs = [...new Set(
  [...appJs.matchAll(/getElementById\(["']([^"']+)["']\)/g)]
    .map((match) => match[1])
    .filter((id) => !idSet.has(id) && !dynamicIds.has(id))
)];
assert(missingElementRefs.length === 0, "Missing getElementById targets: " + missingElementRefs.join(", "));

const localAssets = [...html.matchAll(/(?:src|href)=["'](\/[^"']+)["']/g)].map((match) => match[1]);
for (const asset of localAssets) {
  assert(fs.existsSync(path.join(publicDir, asset.slice(1))), "Referenced local asset is missing: " + asset);
}

assert((appJs.match(/petTypeSelect\.addEventListener\(["']change["']/g) || []).length === 1, "Type selection must have exactly one change handler.");
assert(appJs.includes('if(selected==="other"){') && appJs.includes('petTypeOther.hidden=false;'), "Type Other must show its text entry.");
assert(appJs.includes('else if(selected==="dog"||selected==="cat"){') && appJs.includes('petBreedTrigger.hidden=false;'), "Dog/Cat must show only the closed Breed trigger.");
assert(appJs.includes('petTypeChoiceGroup.querySelectorAll("[data-pet-type]")') && appJs.includes('aria-checked') && appJs.includes('petTypeChoiceGroup.addEventListener("keydown"'), "Pet-type selection and keyboard navigation must remain accessible.");
assert(appJs.includes('["unsure"].includes(petBreedInput.value.trim().toLowerCase())'), "Unsure dog/cat breed choice must route to Size or Haircoat follow-up.");
assert(appJs.includes('petTypeOther.focus({preventScroll:true});'), "Type=Other must focus its custom-type entry directly.");
assert(html.includes('id="confirmPetInformation"') && html.includes('id="confirmPetInformation" class="section-final-confirm" hidden'), "Legacy Patient Information confirmation placeholder must remain hidden.");
assert(html.includes('id="whiteboard"') && html.includes('id="whiteboardList"') && appJs.includes('className = "whiteboard-patient"'), "The staff whiteboard must replace the admin panel.");
assert(html.includes('id="whiteboardAddPatientOpen"') && html.includes('id="whiteboardAddPatientForm"') && html.includes('id="whiteboardNewPatientName"') && appJs.includes('fetch("/api/whiteboard/checkins"'), "Staff quick intake must be available from the whiteboard.");
assert(appJs.includes('fetch("/api/whiteboard/checkins?limit=75"') && appJs.includes('fetch("/api/checkins",'), "Client submission and staff whiteboard API calls are required.");
assert(fs.existsSync(path.join(__dirname, "..", "functions", "api", "checkins.js")), "Public D1 check-in API is missing.");
assert(fs.existsSync(path.join(__dirname, "..", "functions", "api", "whiteboard", "checkins.js")), "Staff whiteboard list API is missing.");
assert(fs.existsSync(path.join(__dirname, "..", "functions", "api", "whiteboard", "checkins", "[id].js")), "Staff whiteboard detail API is missing.");
assert(fs.existsSync(path.join(__dirname, "..", "functions", "_middleware.js")), "Staff API access middleware is missing.");
assert(fs.existsSync(path.join(__dirname, "..", "migrations", "0001_initial.sql")), "Versioned D1 schema migration is missing.");
assert(fs.existsSync(path.join(__dirname, "..", "migrations", "0002_add_intake_details.sql")) && fs.existsSync(path.join(__dirname, "..", "migrations", "0003_checkin_idempotency.sql")) && fs.existsSync(path.join(__dirname, "..", "migrations", "0004_staff_auth.sql")) && fs.existsSync(path.join(__dirname, "..", "migrations", "0005_pet_gender_and_fixed_status.sql")) && fs.existsSync(path.join(__dirname, "..", "migrations", "0006_clinical_workflows.sql")), "Follow-up D1 migrations are missing.");
assert(html.includes('id="clinicalCaseForm"') && html.includes('id="treatmentOrderForm"') && html.includes('id="clinicalObservationForm"'), "Clinical chart, treatment sheet, and observation forms are required.");
assert(appJs.includes('"/api/clinical/cases/"') && appJs.includes('"/api/clinical/orders/"') && appJs.includes("loadClinicalChart"), "Clinical chart and treatment sheet must be connected to authenticated APIs.");
assert(fs.existsSync(path.join(__dirname, "..", "functions", "api", "clinical", "_clinical.js")) && fs.existsSync(path.join(__dirname, "..", "functions", "api", "clinical", "cases", "[id].js")) && fs.existsSync(path.join(__dirname, "..", "functions", "api", "clinical", "cases", "[id]", "orders.js")) && fs.existsSync(path.join(__dirname, "..", "functions", "api", "clinical", "cases", "[id]", "observations.js")) && fs.existsSync(path.join(__dirname, "..", "functions", "api", "clinical", "orders", "[id].js")), "Clinical chart, order, and observation APIs are required.");
assert(fs.existsSync(path.join(__dirname, "..", "functions", "api", "auth", "setup.js")) && fs.existsSync(path.join(__dirname, "..", "functions", "api", "auth", "login.js")) && fs.existsSync(path.join(__dirname, "..", "functions", "api", "auth", "logout.js")) && fs.existsSync(path.join(__dirname, "..", "functions", "api", "auth", "test-bypass.js")), "Clinic account setup, username/password authentication, and preview test routes are required.");
assert(appJs.includes('postAuth("/api/auth/login"') && appJs.includes('postAuth("/api/auth/setup"') && appJs.includes('"/api/auth/logout"'), "Clinic setup, sign-in, and sign-out must be wired to server authentication.");
assert(css.includes('[hidden]{display:none!important}'), "Hidden-state CSS protection is missing.");

const controls = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)];
const unlabeled = controls.filter((match) => {
  const attrs = match[2];
  if (/\btype=["']hidden["']/i.test(attrs) || /\bhidden(?:\s|=|$)/i.test(attrs)) return false;
  if (/\b(?:aria-label|aria-labelledby|title)=["'][^"']+["']/i.test(attrs)) return false;
  const id = attrs.match(/\bid=["']([^"']+)["']/i)?.[1];
  return !id || (!html.includes('for="' + id + '"') && !html.includes("for='" + id + "'"));
});
assert(unlabeled.length === 0, "Controls need an accessible label, aria-label, aria-labelledby, or title: " + unlabeled.slice(0, 8).map((item) => item[0]).join(" | "));

assert(/^\s*<\/html>\s*$/.test(html.slice(html.lastIndexOf("</body>") + "</body>".length)), "Unexpected content appears after </body>.");
console.log("FetchVet source checks passed: external assets, JavaScript syntax, CSS structure, IDs, references, labels, and required patient flows.");
