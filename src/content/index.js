const ICON_URL = chrome.runtime.getURL('icons/icon16.png');

function injectIcon(input) {
    if (input.dataset.ckInjected) return;
    input.dataset.ckInjected = "true";

    // Create wrapper to position icon
    const wrapper = document.createElement('div');
    wrapper.style.position = 'relative';
    wrapper.style.display = 'inline-block';
    wrapper.style.width = input.offsetWidth + 'px'; // Match input width

    // Insert wrapper before input, then move input into wrapper? 
    // Breaking layout risk. Better: Absolute positioning overlay.
    // Let's attach a sibling and position it over the input.

    // We can't easily wrap inputs without breaking site CSS (flex, grid).
    // Strategy: Append the icon to the input's parent, absolute position it relative to the input.

    // Check if parent has position relative/absolute/fixed
    const parent = input.offsetParent || document.body;

    const icon = document.createElement('img');
    icon.src = ICON_URL;
    icon.className = 'ck-autofill-icon';
    icon.style.position = 'absolute';
    icon.style.cursor = 'pointer';
    icon.style.width = '16px';
    icon.style.height = '16px';
    icon.style.zIndex = '9999';

    // Position 5px from right edge of input
    const updatePosition = () => {
        const rect = input.getBoundingClientRect();
        // Since we are likely appending to body or using fixed position to be safe?
        // Let's try appending to parent first, but that depends on parent's position context.
        // Simplest robust way: Floating UI approach. 
        // For now, let's keep it simple: Absolute positioning relative to the offsetParent.

        icon.style.left = (input.offsetLeft + input.offsetWidth - 24) + 'px';
        icon.style.top = (input.offsetTop + (input.offsetHeight - 16) / 2) + 'px';
    };

    // Attach to input's offset parent
    // Note: this is simplistic and might fail on complex layouts.
    // A more robust way involves a Shadow Host attached to body.

    // Let's try appending to input's parent and hope it handles absolute children.
    input.parentNode.appendChild(icon);
    // Be careful relying on offsetLeft/Top if parent isn't positioned.
    if (window.getComputedStyle(input.parentNode).position === 'static') {
        input.parentNode.style.position = 'relative';
    }

    updatePosition();

    // Re-position on resize
    window.addEventListener('resize', updatePosition);

    icon.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        handleIconClick(input, icon);
    });
}

function handleIconClick(input, icon) {
    console.log("CipherKeep: Icon clicked for", input);
    // Send message to background to find credentials
    chrome.runtime.sendMessage({
        action: 'find_credentials',
        domain: window.location.hostname
    }, (response) => {
        if (response && response.entries) {
            console.log("Found entries:", response.entries);
            showPopup(response.entries, input, icon);
        } else if (response && response.error === 'locked') {
            alert("CipherKeep is locked. Please unlock the extension.");
        } else {
            console.log("No credentials found");
        }
    });
}

function showPopup(entries, input, icon) {
    // TBD: Show dropdown
    // For MVP trace: just fill first entry
    if (entries.length > 0) {
        fillInput(input, entries[0]);
    }
}

function fillInput(input, entry) {
    // Heuristic: If this is password, fill password.
    // If text/email, fill username.
    if (input.type === 'password') {
        input.value = entry.password;
    } else {
        input.value = entry.username;
    }

    // Trigger events for React/Angular/Vue
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    // Try to find the OTHER pair field? 
    // e.g. if we filled password, find nearby username.
    // For now, simple logic.
}

function scanForms() {
    const inputs = document.querySelectorAll('input[type="password"], input[type="email"], input[type="text"]');
    inputs.forEach(input => {
        // Filter out obvious non-login fields
        if (input.type === 'text' && !input.name.toLowerCase().includes('user') && !input.name.toLowerCase().includes('login') && !input.name.toLowerCase().includes('email')) {
            return;
        }

        injectIcon(input);
    });
}

// Initial Scan
scanForms();

// Observe for dynamic content
const observer = new MutationObserver((mutations) => {
    scanForms();
});
// ... (Observer)
observer.observe(document.body, { childList: true, subtree: true });

// --- Autosave Logic ---

document.addEventListener('submit', (e) => {
    // e.target is the form
    const form = e.target;
    // Delay to let validation pass/fail? 
    // Ideally we assume if submit fires, it's valid enough.
    // Better: listen to 'submit' but allow it, then check if we can snag credentials.

    // We can't know if login failed. 
    // Standard approach: Capture now, ask user.
    // Enhanced: Capture now, store in memory, wait for navigation/success.
    // For MVP: Prompt immediately (like simple browsers).

    const creds = captureCredentials(form);
    if (creds && creds.password) {
        // Show modal
        showSavePrompt(creds);
    }
}, true); // Capture phase

function captureCredentials(form) {
    const inputs = form.querySelectorAll('input');
    let username = '';
    let password = '';

    inputs.forEach(input => {
        if (input.type === 'password') {
            password = input.value;
            // Look for username nearby
            // Heuristic: previous input type=text/email
        } else if ((input.type === 'text' || input.type === 'email') && !username) {
            username = input.value;
        }
    });

    // If no specific username field found, maybe it's the only text field?
    // Refine username finding logic if needed.

    if (password) {
        return { username: username || 'Unknown', password, url: window.location.href, title: document.title };
    }
    return null;
}

function showSavePrompt(creds) {
    // Use Shadow DOM to isolate UI
    const host = document.createElement('div');
    host.style.position = 'fixed';
    host.style.top = '20px';
    host.style.right = '20px';
    host.style.zIndex = '2147483647'; // Max Z-index
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });

    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
        background: #0f172a;
        color: #f8fafc;
        padding: 16px;
        border-radius: 12px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.5);
        border: 1px solid rgba(255,255,255,0.1);
        font-family: system-ui, sans-serif;
        width: 300px;
        backdrop-filter: blur(10px);
    `;

    wrapper.innerHTML = `
        <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">Save to CipherKeep?</h3>
        <p style="margin: 0 0 12px 0; font-size: 13px; color: #94a3b8;">
            Do you want to save the password for <strong>${creds.username}</strong>?
        </p>
        <div style="display: flex; gap: 8px; justify-content: flex-end;">
            <button id="ck-ignore" style="
                background: transparent;
                border: none;
                color: #94a3b8;
                cursor: pointer;
                padding: 6px 12px;
                font-size: 13px;
            ">Never</button>
            <button id="ck-save" style="
                background: #3b82f6;
                color: white;
                border: none;
                padding: 6px 12px;
                border-radius: 6px;
                cursor: pointer;
                font-weight: 600;
                font-size: 13px;
            ">Save</button>
        </div>
    `;

    shadow.appendChild(wrapper);

    shadow.getElementById('ck-save').addEventListener('click', () => {
        chrome.runtime.sendMessage({
            action: 'save_credentials',
            data: creds
        }, (response) => {
            if (response.success) {
                wrapper.innerHTML = `<p style="color: #10b981; margin: 0;">Saved!</p>`;
                setTimeout(() => host.remove(), 2000);
            } else {
                alert("Failed to save: " + (response.error || 'Unknown error'));
                host.remove();
            }
        });
    });

    shadow.getElementById('ck-ignore').addEventListener('click', () => {
        host.remove();
    });

    // Auto-remove after 15s if ignored
    setTimeout(() => { if (host.isConnected) host.remove(); }, 15000);
}

