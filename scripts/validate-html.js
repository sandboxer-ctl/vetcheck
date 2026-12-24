const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const file = path.join(__dirname, "..", "public", "index.html");
const html = fs.readFileSync(file, "utf8");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const styles = [...html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi)];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function balancedCss(source) {
  let depth = 0;
  let quote = "";
  let comment = false;
  let escaped = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];

    if (comment) {
      if (char === "*" && next === "/") {
        comment = false;
        i += 1;
      }
      continue;
    }

    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === "\\") {
        escaped = true;
        continue;
      }
      if (char === quote) quote = "";
      continue;
    }

    if (char === "/" && next === "*") {
      comment = true;
      i += 1;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth < 0) return false;
  }

  return depth === 0 && !quote && !comment;
}

assert(html.includes('id="petBreedChoiceMenu"'), "Custom Breed choice menu is missing.");
assert(html.includes('data-breed-choice="select"'), "Select breed choice is missing.");
assert(html.includes('data-breed-choice="other"'), "Other breed choice is missing.");
assert(html.includes('data-breed-choice="unknown"'), "Unknown breed choice is missing.");
assert(html.includes('const petBreedChoiceMenu=document.getElementById("petBreedChoiceMenu")'), "Custom Breed menu reference is missing.");
assert(html.includes('id="petTypeChoiceGroup"') && html.includes('role="radiogroup"'), "Direct pet-type choice group is missing.");
assert((html.match(/class="pet-type-choice"/g) || []).length === 3, "Pet type must offer exactly three direct choices.");
assert(html.includes('data-pet-type="dog"') && html.includes('data-pet-type="cat"') && html.includes('data-pet-type="other"'), "Dog, Cat, and Other direct choices are required.");
assert(html.includes('petTypeChoiceGroup.querySelectorAll("[data-pet-type]")'), "Pet type choices must be wired to the shared state.");
assert(!html.includes("petTypeTrigger") && !html.includes("petTypeMenu"), "The old Type dropdown/menu must be fully removed.");
assert(html.includes('id="petBreedTrigger"'), "Closed Breed trigger missing.");
assert(html.includes('petBreedTrigger.addEventListener("click"'), "Breed must open from a button tap.");
assert(html.includes('.pet-type-choice[aria-checked="true"]'), "Selected pet type needs a clear visual state.");
assert(html.includes('height:48px;min-height:48px'), "Pet type choices must match the standard 48px field height.");
assert(html.includes('font-size:12pt;font-weight:400;line-height:normal;text-align:center;text-transform:lowercase'), "Pet type text must match the standard field text size and weight.");
assert(html.includes('color:#9AA69C'), "Pet type text must match the field placeholder color.");
assert(!html.includes("Reveal the visible, touch-friendly Breed choices independently"), "Obsolete duplicate fallback script remains.");
assert(html.includes('if(choice==="unknown"||choice==="other")'), "Unknown and other breed choices must both be handled.");
assert(html.includes('const followUpMenu=unknownDog?sizeMenu:unknownCat?coatMenu:null;'), "Unknown dog/cat must select the species-specific follow-up menu.");
assert(html.includes('if(followUpMenu) followUpMenu.scrollIntoView({block:"nearest",behavior:"smooth"});'), "Unknown dog/cat follow-up must be brought into view without invoking the iOS native picker.");
assert(html.includes('id="petDogSizeMenu"') && html.includes('id="petCatCoatMenu"'), "Dog Size and Cat Haircoat controls must exist.");

assert(scripts.length > 0, "No inline JavaScript blocks found.");
assert((html.match(/<script\b/gi) || []).length === scripts.length, "Unclosed or malformed script tag.");
assert((html.match(/<style\b/gi) || []).length === styles.length, "Unclosed or malformed style tag.");

const syntaxErrors = [];
scripts.forEach((match, index) => {
  try {
    new vm.Script(match[2], { filename: `inline-script-${index + 1}.js` });
  } catch (error) {
    syntaxErrors.push(`Script ${index + 1}: ${error.message}`);
  }
});
assert(syntaxErrors.length === 0, syntaxErrors.join("\n"));

const cssErrors = styles
  .map((match, index) => balancedCss(match[2]) ? null : `Style block ${index + 1} has unbalanced CSS.`)
  .filter(Boolean);
assert(cssErrors.length === 0, cssErrors.join("\n"));

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
assert(duplicateIds.length === 0, `Duplicate HTML IDs: ${duplicateIds.join(", ")}`);

const idSet = new Set(ids);
const dynamicIds = new Set(["petBreedNext"]);
const missingElementRefs = [...new Set(
  [...html.matchAll(/getElementById\(["']([^"']+)["']\)/g)]
    .map((match) => match[1])
    .filter((id) => !idSet.has(id) && !dynamicIds.has(id))
)];
assert(missingElementRefs.length === 0, `Missing getElementById targets: ${missingElementRefs.join(", ")}`);

assert(html.includes('const petGenderType = document.getElementById("petGenderType")'), "Pet gender menu declaration is missing.");
assert(html.includes('petColorOptions.addEventListener("change", () => autoOpenNextTypeMenu(petColorOptions))') && !html.includes("[petColorOptions, petGenderType]"), "Only the color selector may use the generic auto-expand menu handler; gender uses its shared accessible button menus.");
assert(html.includes('id="petGenderTypeDropdown"') && html.includes('id="petGenderStatusDropdown"'), "Both gender dropdown containers must exist.");
assert(html.includes('function createPetGenderOption(value)') && html.includes('function renderPetGenderFollowup({ resetStatus = true } = {})'), "Gender options must be created through one shared renderer.");
assert(!html.includes("function populatePetGenderStatus()"), "Duplicate gender status population function must be removed.");
assert((html.match(/function createPetGenderOption\(/g) || []).length === 1, "Gender option creation must have one implementation.");
assert(html.includes('role="listbox"') && html.includes('role="option"') && html.includes("pet-gender-menu-trigger"), "Gender menus must expose accessible button options and listbox semantics.");
assert(html.includes(".pet-gender-menu-trigger") && html.includes(".pet-gender-menu-option") && html.includes("petGenderTypeTrigger"), "Cross-platform gender menu styling is missing.");
assert((html.match(/petTypeSelect\.addEventListener\(["']change["']/g) || []).length === 1, "Type selection must have exactly one change handler.");
assert(html.includes('if(selected==="other"){') && html.includes('petTypeOther.hidden=false;'), "Type Other must show its text entry.");
assert(html.includes('else if(selected==="dog"||selected==="cat"){') && html.includes('petBreedTrigger.hidden=false;'), "Dog/Cat must show only the closed Breed trigger.");
assert(html.includes('petTypeChoiceGroup.querySelectorAll("[data-pet-type]")') && html.includes('aria-checked') && html.includes('petTypeChoiceGroup.addEventListener("keydown"'), "Type choice state and keyboard navigation must remain accessible.");
assert(html.includes('if(choice==="unknown"||choice==="other")'), "Unknown and other breed choices must both be handled.");
assert(html.includes('["unknown","other"].includes(petBreedInput.value.trim().toLowerCase())'), "Other dog/cat breed choice must route to size or haircoat follow-up.");
assert(html.includes('if(selected==="other"){') && html.includes('petTypeOther.hidden=false;') && html.includes('petTypeOther.focus({preventScroll:true});'), "Type=Other must reveal and focus its custom-type entry directly.");
assert(!html.includes("[petTypeSelect, petColorOptions, petGenderType]"), "Type menu must not depend on deferred generic menu expansion.");
assert(html.includes("const followUpMenu=unknownDog?sizeMenu:unknownCat?coatMenu:null;"), "Unknown dog/cat must select the species-specific follow-up menu.");
assert(!html.includes("expandSelectionMenu(followUpMenu);"), "Unknown dog/cat follow-up must not trigger the iOS native picker.");
assert(html.includes('if(followUpMenu) followUpMenu.scrollIntoView({block:"nearest",behavior:"smooth"});'), "Unknown dog/cat follow-up must be brought into view.");
assert(html.includes('id="confirmPetInformation"'), "Patient Information confirmation control is missing.");
assert(html.includes('#workspace #petBreedChoice[hidden]{display:none!important}') || html.includes('[hidden]{display:none!important}'), "Hidden Breed state must be protected.");

const bodyClose = html.lastIndexOf("</body>");
const htmlClose = html.lastIndexOf("</html>");
assert(bodyClose >= 0 && htmlClose > bodyClose, "Document closing tags are missing or out of order.");
assert(/^\s*<\/html>\s*$/.test(html.slice(bodyClose + "</body>".length)), "Unexpected content appears after </body>.");
assert(styles.every((match) => match.index + match[0].length < bodyClose), "A style block appears outside the document body.");
assert(scripts.every((match) => match.index + match[0].length < bodyClose), "A script block appears outside the document body.");

console.log(`FetchVet source checks passed: ${scripts.length} inline scripts, ${styles.length} style blocks, no duplicate IDs.`);

assert(html.includes('id="petGenderStatusQuestion"'), "Gender-specific spay/neuter question is missing.");
assert(html.includes('gender === "female"') && html.includes('"is your pet spayed?"') && html.includes('"is your pet neutered?"'), "Gender-specific reproductive question text is incorrect.");
assert(html.includes('const choices = gender ? ["yes", "no", "unknown"] : [];') && html.includes('choices.forEach(value => petGenderStatus.add(new Option(value, value)))'), "Reproductive status choices must be yes, no, and unknown.");
assert(html.includes('status === "yes" ? "spayed female" : status === "no" ? "intact female" : "female"'), "Female reproductive status must map to the correct final patient label.");
assert(html.includes('status === "yes" ? "neutered male" : status === "no" ? "intact male" : "male"'), "Male reproductive status must map to the correct final patient label.");
assert(html.includes('petGenderSummary.dataset.gender = gender') && html.includes('petGenderSummary.dataset.status = status'), "Editing a confirmed gender must preserve the original selections.");
