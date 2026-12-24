// Keep this validation entry point in the preview workflow path filter for deployment retries.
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

const earlyBreedScript = html.indexOf("Keep the Breed menu responsive even if a later intake script fails to initialize.");
const mainIntakeScript = html.indexOf("<script>", html.indexOf("</script>") + 9);
assert(earlyBreedScript >= 0 && mainIntakeScript > earlyBreedScript, "Breed menu fallback must run before the main intake script.");
assert(html.includes('typeField.addEventListener("change", syncBreedMenu)'), "Dog/Cat Type changes must independently reveal Breed.");
assert(html.includes("breedField.size = 2"), "Breed fallback must expose both breed choices immediately.");
assert(html.includes('filter(option => !option.disabled && !option.hidden && option.value !== "")'), "Expanded selectors must size to visible choices only.");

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
assert(html.includes('petColorOptions.addEventListener("change", () => autoOpenNextTypeMenu(petColorOptions))'), "Color menu progression must remain enabled.");
assert(!html.includes("menu === petGenderType"), "Gender must not use the forced expanded-list menu behavior.");
assert(html.includes("function populatePetGenderStatus(gender, selectedValue = \"")"), "Gender status options must be populated through the shared helper.");
assert(html.includes('petGenderStatus.addEventListener("change"'), "Gender status selection must reveal its confirmation control.");
assert(html.includes("populatePetGenderStatus(gender, status)"), "Reopening the gender summary must restore the saved status.");
assert(!/petGender(Type|Status)\\.size\\s*=/.test(html), "Gender selectors must retain native single-row select behavior.");
assert((html.match(/petTypeSelect\.addEventListener\(["']change["']/g) || []).length === 1, "Type selection must have exactly one change handler.");
assert(/if\(selected==="dog"\|\|selected==="cat"\)\{[\s\S]{0,300}expandSelectionMenu\(petBreedChoice\);/.test(html), "Dog/Cat Type changes must reveal and expand Breed choices immediately.");
assert(!html.includes("[petTypeSelect, petColorOptions, petGenderType]"), "Type menu must not depend on deferred generic menu expansion.");
assert(html.includes("const followUpMenu=unknownDog?sizeMenu:unknownCat?coatMenu:null;"), "Unknown dog/cat must select the species-specific follow-up menu.");
assert(html.includes("expandSelectionMenu(followUpMenu);"), "Unknown dog/cat must immediately expand Size or Haircoat length choices.");
assert(html.includes("followUpMenu.scrollIntoView({block:\"nearest\",behavior:\"smooth\"});"), "Unknown dog/cat follow-up must be brought into view.");
assert(html.includes('id="confirmPetInformation"'), "Patient Information confirmation control is missing.");
assert(html.includes('#workspace #petBreedChoice[hidden]{display:none!important}'), "Hidden Breed selector is not protected from display overrides.");

const bodyClose = html.lastIndexOf("</body>");
const htmlClose = html.lastIndexOf("</html>");
assert(bodyClose >= 0 && htmlClose > bodyClose, "Document closing tags are missing or out of order.");
assert(/^\s*<\/html>\s*$/.test(html.slice(bodyClose + "</body>".length)), "Unexpected content appears after </body>.");
assert(styles.every((match) => match.index + match[0].length < bodyClose), "A style block appears outside the document body.");
assert(scripts.every((match) => match.index + match[0].length < bodyClose), "A script block appears outside the document body.");

console.log(`FetchVet source checks passed: ${scripts.length} inline scripts, ${styles.length} style blocks, no duplicate IDs.`);
