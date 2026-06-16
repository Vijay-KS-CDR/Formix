// FIELD MAPS
const FIELD_MAP = {
    name: ["full name", "fullname", "candidate", "your name", "name"],
    email: ["email", "e-mail", "email address", "e-mail address", "gmail", "gmail address", "google mail", "mail id", "email id"],
    phone: ["phone", "mobile", "telephone", "tel"],
    gender: ["gender", "sex", "select gender", "choose gender", "male/female", "female/male", "male female", "select sex"],

    door: ["door", "flat", "house no", "house number", "apt", "apartment", "unit"],
    street: ["street", "address line 1", "address1", "addr1", "line 1", "line1"],
    street2: ["address line 2", "address2", "addr2", "line 2", "line2", "landmark", "area", "locality"],
    city: ["city", "town", "district", "dist"],
    state: ["state", "province", "region"],
    pincode: ["pincode", "pin code", "postal", "zip", "post code", "zipcode", "zip code"],
    country: ["country"],
    address: ["address", "address line"]
};

const FIELD_PRIORITY = {
    email: 10,
    phone: 9,
    pincode: 8,
    door: 7,
    street: 7,
    street2: 7,
    city: 7,
    state: 7,
    country: 7,
    address: 6,
    gender: 5,
    name: 4
};

const TYPE_DELAY = 15;

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function normalizeText(value) {
    return String(value || "").trim().toLowerCase();
}

function getElementText(element) {
    if (!element) return "";
    if (element.getAttribute && element.getAttribute("aria-label")) {
        return element.getAttribute("aria-label").trim();
    }
    if (element.innerText) {
        return element.innerText.trim();
    }
    if (element.textContent) {
        return element.textContent.trim();
    }
    return "";
}

function getLabelText(element) {
    if (!element) return "";
    if (element.id) {
        const label = document.querySelector(`label[for="${element.id}"]`);
        if (label) return label.innerText.trim();
    }
    const wrappedLabel = element.closest("label");
    if (wrappedLabel) return wrappedLabel.innerText.trim();
    return "";
}

function getAriaLabelText(element) {
    if (!element) return "";
    const ariaLabel = element.getAttribute("aria-label");
    if (ariaLabel) return ariaLabel.trim();
    const ariaLabelledBy = element.getAttribute("aria-labelledby");
    if (ariaLabelledBy) {
        const target = document.getElementById(ariaLabelledBy);
        if (target) return target.innerText.trim();
    }
    return "";
}

function getFieldsetLegendText(element) {
    if (!element) return "";
    const fieldset = element.closest("fieldset");
    if (fieldset) {
        const legend = fieldset.querySelector("legend");
        if (legend) return legend.innerText.trim();
    }
    return "";
}

function getPreviousText(element) {
    if (!element) return "";
    const sibling = element.previousElementSibling;
    if (sibling && ["LABEL", "SPAN", "P", "DIV", "H1", "H2", "H3", "H4", "LI"].includes(sibling.tagName)) {
        return sibling.innerText.trim();
    }
    return "";
}

function getNearestText(element) {
    if (!element) return "";
    let current = element.parentElement;
    for (let i = 0; i < 5; i++) {
        if (!current) break;
        const siblings = [...(current.parentElement?.children || [])];
        const index = siblings.indexOf(current);
        for (let j = Math.max(0, index - 3); j < index; j++) {
            const sibling = siblings[j];
            if (!sibling) continue;
            if (["LABEL", "SPAN", "P", "DIV", "H1", "H2", "H3", "H4", "LI"].includes(sibling.tagName)) {
                const text = sibling.innerText.trim();
                if (text && text.length < 120) return text;
            }
        }
        current = current.parentElement;
    }
    return "";
}

function getFieldText(element) {
    const parts = [
        element.name,
        element.id,
        element.placeholder,
        getLabelText(element),
        getAriaLabelText(element),
        element.title,
        element.type,
        element.getAttribute("autocomplete"),
        getFieldsetLegendText(element),
        getPreviousText(element),
        getNearestText(element)
    ];
    return parts.filter(Boolean).join(" ").toLowerCase();
}

function isEmailFieldText(text) {
    if (!text) return false;
    const value = normalizeText(text);
    const strongEmailAliases = [
        "gmail",
        "gmail address",
        "email address",
        "e-mail address",
        "google mail",
        "mail id",
        "email id"
    ];
    if (strongEmailAliases.some(alias => value.includes(alias))) return true;
    return value.includes("email");
}

function detectField(fieldText) {
    const normalizedText = normalizeText(fieldText);
    if (isEmailFieldText(normalizedText)) {
        return "email";
    }

    let bestField = null;
    let bestPriority = -1;
    for (const field in FIELD_MAP) {
        const aliases = FIELD_MAP[field];
        for (let i = 0; i < aliases.length; i++) {
            const alias = aliases[i];
            if (normalizedText.includes(alias)) {
                const priority = FIELD_PRIORITY[field] || 0;
                if (priority > bestPriority) {
                    bestPriority = priority;
                    bestField = field;
                }
                break;
            }
        }
    }
    return bestField;
}

function hasGenderFieldText(text) {
    if (!text) return false;
    const value = normalizeText(text);
    return value.includes("gender") || value.includes("sex") ||
        value.includes("select gender") || value.includes("choose gender") ||
        value.includes("male/female") || value.includes("female/male") ||
        value.includes("male female");
}

function isElementHidden(element) {
    if (!element) return true;
    if (element.type === "hidden") return true;
    if (element.disabled) return true;
    if (element.readOnly) return true;
    if (element.hidden) return true;
    if (element.getAttribute && element.getAttribute("aria-hidden") === "true") return true;
    const style = window.getComputedStyle(element);
    if (!style) return true;
    if (style.display === "none") return true;
    if (style.visibility === "hidden") return true;
    if (style.opacity === "0") return true;
    return false;
}

function buildAddressLines(profile) {
    const address = profile.address || {};
    const line1 = [address.door, address.street].filter(Boolean).join(", ");
    const line2 = [address.area, address.city, address.state, address.pincode, address.country].filter(Boolean).join(", ");
    const full = [line1, address.landmark, line2].filter(Boolean).join(", ");
    return { line1, line2, full };
}

function resolveValue(profile, field) {
    const address = profile.address || {};
    switch (field) {
        case "door": return address.door || "";
        case "street": return address.street || "";
        case "street2": return address.street2 || "";
        case "city": return address.city || "";
        case "state": return address.state || "";
        case "pincode": return address.pincode || "";
        case "country": return address.country || "";
        case "address": return buildAddressLines(profile).full;
        case "name": return profile.name || "";
        case "email": return profile.email || "";
        case "phone": return profile.phone || "";
        case "gender": return profile.gender || "";
        default: return "";
    }
}

function normalizeGenderString(value) {
    const text = normalizeText(value);
    if (text === "m" || text === "male" || text === "man") return "male";
    if (text === "f" || text === "female" || text === "woman") return "female";
    if (text === "other" || text === "non-binary" || text === "nonbinary" || text === "prefer not to say") return "other";
    return text;
}

function isGenderOptionText(text, gender) {
    if (!text || !gender) return false;
    const value = normalizeText(text);
    const g = normalizeText(gender);
    if (g === "male") {
        return value === "m" || value === "male" || value === "man" ||
            value.includes("male") || value.includes("man");
    }
    if (g === "female") {
        return value === "f" || value === "female" || value === "woman" ||
            value.includes("female") || value.includes("woman");
    }
    if (g === "other") {
        return value === "other" || value.includes("non-binary") ||
            value.includes("nonbinary") || value.includes("prefer not to say") ||
            value === "o";
    }
    // fallback: direct match
    return value === g || value.includes(g);
}

function getOptionScore(optionText, optionValue, targetText) {
    const optionLower = normalizeText(optionText);
    const valueLower = normalizeText(optionValue);
    const targetLower = normalizeText(targetText);
    if (!targetLower) return 0;
    if (optionLower === targetLower || valueLower === targetLower) return 100;
    if (optionLower.includes(targetLower) || valueLower.includes(targetLower)) return 80;
    if (targetLower.includes(optionLower) && optionLower.length > 1) return 70;
    if (optionLower.startsWith(targetLower) || valueLower.startsWith(targetLower)) return 60;
    return 0;
}

function dispatchInputEvent(element) {
    element.dispatchEvent(new Event("input", { bubbles: true }));
}

function dispatchChangeEvent(element) {
    element.dispatchEvent(new Event("change", { bubbles: true }));
}

function setNativeValue(element, value) {
    const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value");
    if (descriptor && typeof descriptor.set === "function") {
        descriptor.set.call(element, value);
    } else {
        element.value = value;
    }
    if (element._valueTracker && typeof element._valueTracker.setValue === "function") {
        element._valueTracker.setValue(value);
    }
}

function isReactInput(element) {
    return !!element._valueTracker || element.hasAttribute("data-reactid") || element.hasAttribute("data-reactroot");
}

async function typeIntoContentEditable(element, text) {
    element.focus();
    element.innerText = "";
    dispatchInputEvent(element);
    let current = "";
    for (let i = 0; i < text.length; i++) {
        current += text[i];
        element.innerText = current;
        dispatchInputEvent(element);
        await sleep(TYPE_DELAY);
    }
    dispatchChangeEvent(element);
    element.blur();
}

async function typeText(element, text) {
    element.focus();
    if (element.isContentEditable || element.getAttribute("role") === "textbox") {
        await typeIntoContentEditable(element, text);
        return;
    }
    if (isReactInput(element)) {
        setNativeValue(element, "");
        dispatchInputEvent(element);
        let current = "";
        for (let i = 0; i < text.length; i++) {
            current += text[i];
            setNativeValue(element, current);
            dispatchInputEvent(element);
            await sleep(TYPE_DELAY);
        }
        dispatchChangeEvent(element);
        element.blur();
        return;
    }
    setNativeValue(element, text);
    dispatchInputEvent(element);
    dispatchChangeEvent(element);
    element.blur();
}

function clickElement(element) {
    if (!element) return;
    element.focus();
    element.click();
}

function getOptionText(option) {
    if (!option) return "";
    if (option.getAttribute) {
        const ariaLabel = option.getAttribute("aria-label");
        if (ariaLabel) return ariaLabel.trim();
    }
    // For <option> elements, prefer innerText/textContent over value
    if (option.tagName === "OPTION") {
        return (option.innerText || option.textContent || "").trim();
    }
    if (option.value) return String(option.value).trim();
    return getElementText(option);
}

function getDropdownControlRoot(control) {
    if (!control) return null;
    const ariaControls = control.getAttribute && (control.getAttribute("aria-controls") || control.getAttribute("aria-owns"));
    if (ariaControls) {
        const root = document.getElementById(ariaControls);
        if (root) return root;
    }
    const openedList = document.querySelector("[role='listbox'], [role='presentation'], .ant-select-dropdown, .MuiPaper-root, .headlessui-listbox, .radix-select, .react-select__menu");
    if (openedList) return openedList;
    const nextSibling = control.nextElementSibling;
    if (nextSibling && (nextSibling.getAttribute("role") === "listbox" || nextSibling.className.includes("dropdown") || nextSibling.getAttribute("role") === "presentation")) {
        return nextSibling;
    }
    const parent = control.parentElement;
    if (parent) {
        const listBox = parent.querySelector("[role='listbox'], [role='presentation'], .ant-select-dropdown, .MuiPaper-root, .headlessui-listbox, .radix-select, .react-select__menu");
        if (listBox) return listBox;
    }
    return document.body;
}

function getDropdownOptions(root, control) {
    const selectors = "[role='option'], option, li, button, [role='menuitem'], [role='listitem']";
    const rawOptions = Array.from((root || document.body).querySelectorAll(selectors));
    return rawOptions.filter(option => {
        if (!option || option === control) return false;
        if (isElementHidden(option)) return false;
        if (option.closest && option.closest("[role='combobox'], [role='listbox'], .react-select__control, .MuiSelect-root, .ant-select") == null && option.tagName === "OPTION") return true;
        const text = getOptionText(option);
        return text && text.length < 120;
    });
}

async function fillSelect(select, value) {
    const normalizedTarget = normalizeText(value);
    let bestOption = null;
    let bestScore = 0;
    for (let i = 0; i < select.options.length; i++) {
        const option = select.options[i];
        const optText = (option.innerText || option.textContent || "").trim();
        const score = getOptionScore(optText, option.value, normalizedTarget);
        if (score > bestScore) {
            bestScore = score;
            bestOption = option;
        }
    }
    if (bestOption && bestScore > 0) {
        select.value = bestOption.value;
        dispatchInputEvent(select);
        dispatchChangeEvent(select);
        console.log("FORMIX SELECT filled:", bestOption.value);
        return true;
    }
    return false;
}

function isCustomDropdownControl(element) {
    if (!element) return false;
    const role = element.getAttribute && element.getAttribute("role");
    const hasPopup = element.getAttribute && element.getAttribute("aria-haspopup") === "listbox";
    const className = element.className || "";
    const customClass = className.includes("MuiSelect-root") || className.includes("ant-select") || className.includes("react-select__control") || className.includes("headlessui-listbox__button") || className.includes("radix-select-trigger") || className.includes("chakra-select");
    return element.tagName === "SELECT" || role === "combobox" || role === "listbox" || hasPopup || customClass;
}

async function fillCustomDropdown(control, value) {
    if (!control || !value) return false;
    console.log("FORMIX CUSTOM DROPDOWN FOUND", control.tagName, control.name || control.id || control.getAttribute("role"));
    clickElement(control);
    await sleep(300);
    const root = getDropdownControlRoot(control);
    let options = getDropdownOptions(root, control);
    if (!options || options.length === 0) {
        options = getDropdownOptions(document.body, control);
    }
    let bestOption = null;
    let bestScore = 0;
    for (let i = 0; i < options.length; i++) {
        const option = options[i];
        const score = getOptionScore(getOptionText(option), option.value || "", value);
        if (score > bestScore) {
            bestScore = score;
            bestOption = option;
        }
    }
    if (bestOption) {
        console.log("FORMIX OPTION CLICKED", getOptionText(bestOption));
        clickElement(bestOption);
        dispatchInputEvent(control);
        dispatchChangeEvent(control);
        return true;
    }
    return false;
}

// ─── RADIO BUTTON HANDLING ────────────────────────────────────────────────────

/**
 * Fill a standard <input type="radio"> group by name.
 * Finds all radios sharing the same `name`, then picks the one
 * whose value / label matches the target gender.
 */
function fillRadioGroup(radioName, genderNormalized) {
    if (!radioName || !genderNormalized) return false;
    const radios = Array.from(document.querySelectorAll(`input[type="radio"][name="${radioName}"]`))
        .filter(r => !isElementHidden(r));
    if (!radios.length) return false;

    for (const radio of radios) {
        const labelText = getLabelText(radio);
        const radioValue = radio.value || "";
        const combined = (normalizeText(labelText) + " " + normalizeText(radioValue)).trim();
        if (isGenderOptionText(combined, genderNormalized) ||
            isGenderOptionText(labelText, genderNormalized) ||
            isGenderOptionText(radioValue, genderNormalized)) {
            radio.checked = true;
            radio.click();
            dispatchInputEvent(radio);
            dispatchChangeEvent(radio);
            console.log("FORMIX RADIO filled:", radioName, "=>", radioValue || labelText);
            return true;
        }
    }
    return false;
}

/**
 * Collect all unique radio group names on the page and try to fill
 * those that look like a gender field.
 */
function fillAllGenderRadios(genderNormalized) {
    if (!genderNormalized) return false;
    const allRadios = Array.from(document.querySelectorAll('input[type="radio"]'))
        .filter(r => !isElementHidden(r));

    // Group by name
    const groups = {};
    for (const radio of allRadios) {
        const key = radio.name || "__unnamed__";
        groups[key] = groups[key] || [];
        groups[key].push(radio);
    }

    let filled = false;
    for (const [name, radios] of Object.entries(groups)) {
        // Determine if this group is a gender group:
        // 1) Any radio has a label/id/value that looks like gender option text
        // 2) Or a surrounding label/fieldset mentions "gender"
        const firstRadio = radios[0];
        const groupContextText = [
            getFieldsetLegendText(firstRadio),
            getLabelText(firstRadio),
            getAriaLabelText(firstRadio),
            getPreviousText(firstRadio.closest(".radio-group") || firstRadio.parentElement || firstRadio),
            getNearestText(firstRadio)
        ].join(" ");

        const hasGenderContext = hasGenderFieldText(groupContextText) ||
            // Also check the parent/sibling labels for "gender" keyword
            hasGenderFieldText(
                (firstRadio.closest("form") ?
                    Array.from(firstRadio.closest("form").querySelectorAll("label"))
                        .filter(l => {
                            const forAttr = l.getAttribute("for");
                            return radios.some(r => r.id === forAttr || r.name === name);
                        })
                        .map(l => l.innerText).join(" ")
                    : "")
            );

        const genderValues = radios.filter(r =>
            isGenderOptionText(r.value, "male") ||
            isGenderOptionText(r.value, "female") ||
            isGenderOptionText(r.value, "other") ||
            isGenderOptionText(getLabelText(r), "male") ||
            isGenderOptionText(getLabelText(r), "female") ||
            isGenderOptionText(getLabelText(r), "other")
        );

        const looksLikeGenderGroup = hasGenderContext || genderValues.length >= 2;
        if (!looksLikeGenderGroup) continue;

        if (fillRadioGroup(name, genderNormalized)) {
            filled = true;
        }
    }
    return filled;
}

// ─── CUSTOM WIDGET HANDLING (kept from original) ──────────────────────────────

function findGenderControlRoots() {
    const selectors = ["fieldset", "[role='group']", "[role='radiogroup']", ".MuiRadioGroup-root", ".ant-radio-group", ".headlessui-listbox", ".radix-select", "[role='listbox']", "[role='combobox']"];
    const roots = [];
    selectors.forEach(selector => {
        Array.from(document.querySelectorAll(selector)).forEach(element => {
            if (!roots.includes(element) && !isElementHidden(element)) {
                roots.push(element);
            }
        });
    });
    const radioGroups = {};
    Array.from(document.querySelectorAll("input[type='radio']")).forEach(radio => {
        if (!radio.name || isElementHidden(radio)) return;
        const key = radio.name;
        radioGroups[key] = radioGroups[key] || [];
        radioGroups[key].push(radio);
    });
    Object.values(radioGroups).forEach(group => {
        if (!group.length) return;
        const fieldset = group[0].closest("fieldset");
        const groupRoot = fieldset || group[0].closest("[role='group']") || group[0].closest("[role='radiogroup']") || group[0].parentElement || group[0];
        if (groupRoot && !roots.includes(groupRoot)) {
            roots.push(groupRoot);
        }
    });
    return roots;
}

function getGroupLabelText(group) {
    const labelText = getLabelText(group);
    if (labelText) return labelText;
    const ariaText = getAriaLabelText(group);
    if (ariaText) return ariaText;
    const legendText = getFieldsetLegendText(group);
    if (legendText) return legendText;
    const previousText = getPreviousText(group);
    if (previousText) return previousText;
    return getNearestText(group);
}

function getControlLabelText(element) {
    const parts = [
        getLabelText(element),
        getAriaLabelText(element),
        getFieldsetLegendText(element),
        getPreviousText(element),
        getNearestText(element)
    ];
    return parts.filter(Boolean).join(" ");
}

function getVisibleGenderOptions(container) {
    const selectors = "input[type='radio'], [role='radio'], [role='option'], button, div";
    return Array.from(container.querySelectorAll(selectors)).filter(option => {
        if (!option || option === container) return false;
        if (isElementHidden(option)) return false;
        const text = getOptionText(option);
        return text && text.length < 120;
    });
}

function fillCustomRadioGroup(gender) {
    if (!gender) return false;
    const roots = findGenderControlRoots();
    for (let i = 0; i < roots.length; i++) {
        const root = roots[i];
        const groupText = getGroupLabelText(root);
        const isGenderGroup = hasGenderFieldText(groupText);
        const options = getVisibleGenderOptions(root);
        const genderOptions = options.filter(option => isGenderOptionText(getOptionText(option), gender));
        const anyGenderOptions = options.filter(option =>
            isGenderOptionText(getOptionText(option), "male") ||
            isGenderOptionText(getOptionText(option), "female") ||
            isGenderOptionText(getOptionText(option), "other")
        );
        if (!isGenderGroup && anyGenderOptions.length < 2) continue;
        if (genderOptions.length === 0) continue;
        console.log("FORMIX CUSTOM RADIO FOUND", root.tagName, groupText || root.className || root.id);
        const optionToClick = genderOptions[0];
        console.log("FORMIX OPTION CLICKED", getOptionText(optionToClick));
        if (optionToClick.tagName === "INPUT" && optionToClick.type === "radio") {
            if (!optionToClick.checked) {
                optionToClick.click();
                optionToClick.checked = true;
            }
        } else {
            clickElement(optionToClick);
        }
        dispatchInputEvent(optionToClick);
        dispatchChangeEvent(optionToClick);
        return true;
    }
    return false;
}

function isGoogleForms() {
    return location.hostname.includes("docs.google.com");
}

async function fillGoogleFormsRadioGroups(profileGender) {
    if (!profileGender) return false;
    const roots = Array.from(document.querySelectorAll('div[role="radiogroup"]'));
    for (const root of roots) {
        if (isElementHidden(root)) continue;

        const questionText = getGroupLabelText(root) || getPreviousText(root) || getNearestText(root);
        if (!hasGenderFieldText(questionText)) continue;

        console.log("FORMIX GOOGLE RADIO FOUND", questionText);
        const options = Array.from(root.querySelectorAll('div[role="radio"]')).filter(option => !isElementHidden(option));
        for (const option of options) {
            const optionText = getElementText(option);
            if (isGenderOptionText(optionText, profileGender)) {
                clickElement(option);
                dispatchInputEvent(option);
                dispatchChangeEvent(option);
                console.log("FORMIX GOOGLE RADIO CLICKED", optionText);
                return true;
            }
        }
    }
    return false;
}

async function fillGoogleFormsDropdowns(profileGender) {
    if (!profileGender) return false;
    const dropdowns = Array.from(document.querySelectorAll('div[role="listbox"], [aria-haspopup="listbox"]'));
    for (const dropdown of dropdowns) {
        if (isElementHidden(dropdown)) continue;

        const questionText = getGroupLabelText(dropdown) || getPreviousText(dropdown) || getNearestText(dropdown);
        if (!hasGenderFieldText(questionText)) continue;

        console.log("FORMIX GOOGLE DROPDOWN FOUND", questionText);
        clickElement(dropdown);
        await sleep(500);
        const options = Array.from(document.querySelectorAll('div[role="option"]')).filter(option => !isElementHidden(option));
        for (const option of options) {
            const optionText = getElementText(option);
            if (isGenderOptionText(optionText, profileGender)) {
                clickElement(option);
                dispatchInputEvent(option);
                dispatchChangeEvent(option);
                console.log("FORMIX GOOGLE OPTION CLICKED", optionText);
                return true;
            }
        }
    }
    return false;
}

async function fillGoogleForms(profile) {
    const profileGender = normalizeGenderString(profile.gender || "");

    const textFields = Array.from(document.querySelectorAll('div[role="textbox"], [contenteditable="true"]'));
    for (const element of textFields) {
        if (isElementHidden(element)) continue;
        const fieldText = getFieldText(element);
        const field = detectField(fieldText);
        if (!field) continue;
        const value = resolveValue(profile, field);
        if (!value) continue;
        await typeText(element, value);
    }

    await fillGoogleFormsRadioGroups(profileGender);
    await fillGoogleFormsDropdowns(profileGender);
}

async function fillStandardForms(profile, filledElements) {
    const genderNormalized = normalizeGenderString(profile.gender || "");
    const addressLines = buildAddressLines(profile);
    const filledRadioNames = new Set();

    const elements = Array.from(document.querySelectorAll("input, textarea, select"));
    let genericAddressCount = 0;
    for (const element of elements) {
        if (isElementHidden(element)) continue;
        const fieldText = getFieldText(element);
        const field = detectField(fieldText);
        if (field === "address") genericAddressCount += 1;
    }

    let genericAddressIndex = 0;
    for (const element of elements) {
        if (isElementHidden(element)) continue;
        if (filledElements.has(element)) continue;

        const fieldText = getFieldText(element);
        const field = detectField(fieldText);
        const isGenderField = field === "gender" ||
            hasGenderFieldText(fieldText) ||
            hasGenderFieldText(getControlLabelText(element));

        if (element.type === "radio") {
            if (!isGenderField && !element.name) continue;
            const radioName = element.name;
            if (radioName && filledRadioNames.has(radioName)) continue;
            if (genderNormalized && fillRadioGroup(radioName, genderNormalized)) {
                if (radioName) filledRadioNames.add(radioName);
            }
            continue;
        }

        if (element.type === "checkbox") continue;

        let value = "";
        if (field === "address") {
            if (genericAddressCount >= 2) {
                if (genericAddressIndex === 0) {
                    value = addressLines.line1;
                } else if (genericAddressIndex === 1) {
                    value = addressLines.line2;
                } else {
                    genericAddressIndex += 1;
                    continue;
                }
            } else {
                value = addressLines.full;
            }
            genericAddressIndex += 1;
        } else if (isGenderField) {
            value = profile.gender || "";
        } else if (field) {
            value = resolveValue(profile, field);
        }

        if (!value) continue;
        if (!element.offsetParent && element.tagName !== "BODY") continue;

        console.log("FORMIX:", field || "custom", "=>",
            element.tagName, element.name || element.id || element.getAttribute("role") || "unknown", value);

        try {
            if (element.tagName === "SELECT") {
                if (fillSelect(element, value)) {
                    filledElements.add(element);
                }
                continue;
            }

            await typeText(element, value);
            filledElements.add(element);
        } catch (error) {
            console.error("FORMIX: error filling field", error);
        }
    }

    if (genderNormalized) {
        fillAllGenderRadios(genderNormalized);
    }
}

async function fillReactForms(profile, filledElements) {
    const genderNormalized = normalizeGenderString(profile.gender || "");
    const addressLines = buildAddressLines(profile);

    const elements = Array.from(document.querySelectorAll(
        "[role='combobox'], [role='listbox'], [aria-haspopup='listbox'], .MuiSelect-root, .ant-select, " +
        ".react-select__control, .headlessui-listbox__button, .radix-select-trigger"
    ));
    let genericAddressCount = 0;
    for (const element of elements) {
        if (isElementHidden(element)) continue;
        const fieldText = getFieldText(element);
        const field = detectField(fieldText);
        if (field === "address") genericAddressCount += 1;
    }

    let genericAddressIndex = 0;
    for (const element of elements) {
        if (isElementHidden(element)) continue;
        if (filledElements.has(element)) continue;

        const fieldText = getFieldText(element);
        const field = detectField(fieldText);
        const isGenderField = field === "gender" ||
            hasGenderFieldText(fieldText) ||
            hasGenderFieldText(getControlLabelText(element));

        let value = "";
        if (field === "address") {
            if (genericAddressCount >= 2) {
                if (genericAddressIndex === 0) {
                    value = addressLines.line1;
                } else if (genericAddressIndex === 1) {
                    value = addressLines.line2;
                } else {
                    genericAddressIndex += 1;
                    continue;
                }
            } else {
                value = addressLines.full;
            }
            genericAddressIndex += 1;
        } else if (isGenderField) {
            value = profile.gender || "";
        } else if (field) {
            value = resolveValue(profile, field);
        }

        if (!value) continue;
        if (!element.offsetParent && element.tagName !== "BODY") continue;

        console.log("FORMIX:", field || "custom", "=>",
            element.tagName, element.name || element.id || element.getAttribute("role") || "unknown", value);

        try {
            if (element.tagName === "SELECT") {
                if (fillSelect(element, value)) {
                    filledElements.add(element);
                }
                continue;
            }

            if (isCustomDropdownControl(element) && element.tagName !== "SELECT") {
                if (await fillCustomDropdown(element, value)) {
                    filledElements.add(element);
                }
                continue;
            }

            await typeText(element, value);
            filledElements.add(element);
        } catch (error) {
            console.error("FORMIX: error filling field", error);
        }
    }
}

// ─── MAIN AUTOFILL ────────────────────────────────────────────────────────────

async function autofillForm(profile) {
    const filledElements = new Set();
    await fillStandardForms(profile, filledElements);
    await fillReactForms(profile, filledElements);
    if (isGoogleForms()) {
        await fillGoogleForms(profile);
    }
}

function getStoredProfile() {
    return new Promise(resolve => {
        chrome.storage.local.get(["profile"], resolve);
    });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.action !== "fill") {
        return false;
    }
    let responseSent = false;
    (async function () {
        try {
            const data = await getStoredProfile();
            const profile = data.profile;
            if (!profile) {
                console.log("FORMIX: no profile saved");
                sendResponse({ status: "error", reason: "no profile" });
                responseSent = true;
                return;
            }
            await autofillForm(profile);
            console.log("FORMIX: autofill finished");
            sendResponse({ status: "done" });
            responseSent = true;
        } catch (error) {
            console.error("FORMIX: autofill failed", error);
            sendResponse({ status: "error", reason: error.message || "unknown" });
            responseSent = true;
        } finally {
            if (!responseSent) {
                sendResponse({ status: "done" });
            }
        }
    })();
    return true;
});