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
assert(html.includes('typeField.addEventListener("change", syncBreedMenu)'), "Type changes must independently reveal Breed.");
assert(html.includes("breedField.size = 2"), "Breed fallback must expose its choices immediately.");
assert(html.includes('<option value="select">select breed</option><option value="other">other</option><option value="unknown">unknown</option>'), "Breed menu must offer select breed and other, while preserving unknown.");
assert(html.includes('const hasBreedStep = ["dog", "cat", "other"].includes(typeField.value);'), "Dog, Cat, and Other Type choices must all reveal the Breed menu.");
assert(html.includes('if(unknownBreedOption) unknownBreedOption.hidden=selected==="other";'), "Unknown breed must be hidden for non-species Other.");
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
assert(html.includes("[petColorOptions, petGenderType]"), "Pet gender menu change listener is missing.");
assert((html.match(/petTypeSelect\.addEventListener\(["']change["']/g) || []).length === 1, "Type selection must have exactly one change handler.");
assert(/if\(\["dog","cat","other"\]\.includes\(selected\)\)\{[\s\S]{0,300}expandSelectionMenu\(petBreedChoice\);/.test(html), "Dog/Cat/Other Type changes must reveal and expand Breed choices immediately.");
assert(html.includes('if(choice==="unknown"||choice==="other")'), "Unknown and other breed choices must both be handled.");
assert(html.includes('["unknown","other"].includes(petBreedInput.value.trim().toLowerCase())'), "Other dog/cat breed choice must route to size or haircoat follow-up.");
assert(html.includes('petTypeOther.hidden=false;') && html.includes('petTypeOther.focus();'), "Other pet type must reveal and focus its custom-type entry after the Breed menu choice.");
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
