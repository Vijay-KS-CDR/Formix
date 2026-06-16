// Load saved profile on popup open
chrome.storage.local.get(["profile"], (data) => {
    if (!data.profile) return;
    const p = data.profile;
    const a = p.address || {};

    document.getElementById("name").value   = p.name   || "";
    document.getElementById("email").value  = p.email  || "";
    document.getElementById("phone").value  = p.phone  || "";
    document.getElementById("gender").value = p.gender || "";

    document.getElementById("addr-door").value    = a.door    || "";
    document.getElementById("addr-street").value  = a.street  || "";
    document.getElementById("addr-street2").value = a.street2 || "";
    document.getElementById("addr-city").value    = a.city    || "";
    document.getElementById("addr-state").value   = a.state   || "";
    document.getElementById("addr-pincode").value = a.pincode || "";
    document.getElementById("addr-country").value = a.country || "";
});

// Save profile
document.getElementById("saveBtn").addEventListener("click", () => {

    const profile = {
        name:   document.getElementById("name").value.trim(),
        email:  document.getElementById("email").value.trim(),
        phone:  document.getElementById("phone").value.trim(),
        gender: document.getElementById("gender").value.trim(),
        address: {
            door:    document.getElementById("addr-door").value.trim(),
            street:  document.getElementById("addr-street").value.trim(),
            street2: document.getElementById("addr-street2").value.trim(),
            city:    document.getElementById("addr-city").value.trim(),
            state:   document.getElementById("addr-state").value.trim(),
            pincode: document.getElementById("addr-pincode").value.trim(),
            country: document.getElementById("addr-country").value.trim()
        }
    };

    chrome.storage.local.set({ profile }, () => {
        alert("Profile Saved!");
    });
});

// Show profile
document.getElementById("showBtn").addEventListener("click", () => {
    chrome.storage.local.get(["profile"], (data) => {
        if (!data.profile) { alert("No profile saved yet."); return; }
        const p = data.profile;
        const a = p.address || {};
        alert(
            "Name: "    + (p.name   || "") +
            "\nEmail: " + (p.email  || "") +
            "\nPhone: " + (p.phone  || "") +
            "\nGender: "+ (p.gender || "") +
            "\n\n--- Address ---" +
            "\nDoor: "    + (a.door    || "") +
            "\nStreet: "  + (a.street  || "") +
            "\nLine 2: "  + (a.street2 || "") +
            "\nCity: "    + (a.city    || "") +
            "\nState: "   + (a.state   || "") +
            "\nPincode: " + (a.pincode || "") +
            "\nCountry: " + (a.country || "")
        );
    });
});

// Clear
document.getElementById("clearBtn").addEventListener("click", () => {
    chrome.storage.local.clear(() => { alert("All Data Cleared!"); });
});

// Autofill
document.getElementById("fillBtn").addEventListener("click", () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs && tabs[0];
        if (!tab || !tab.id) {
            alert("Error: No active tab found.");
            return;
        }

        if (tab.url && (tab.url.startsWith("chrome://") || tab.url.startsWith("edge://") || tab.url.startsWith("about:") || tab.url.startsWith("chrome-extension://"))) {
            alert("Error: FORMIX cannot autofill this page.");
            return;
        }

        const sendFillMessage = () => {
            chrome.tabs.sendMessage(tab.id, { action: "fill" }, (response) => {
                if (chrome.runtime.lastError) {
                    const message = chrome.runtime.lastError.message || "Unknown error";
                    if (message.includes("Receiving end does not exist")) {
                        chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] }, () => {
                            if (chrome.runtime.lastError) {
                                alert("Error: " + chrome.runtime.lastError.message);
                                return;
                            }
                            chrome.tabs.sendMessage(tab.id, { action: "fill" }, (response2) => {
                                if (chrome.runtime.lastError) {
                                    alert("Error: " + chrome.runtime.lastError.message);
                                }
                            });
                        });
                    } else {
                        alert("Error: " + message);
                    }
                }
            });
        };

        sendFillMessage();
    });
});