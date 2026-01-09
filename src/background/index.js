import { loadSessionKey, clearSessionKey } from '../lib/store';
import { getVault } from '../lib/vault';

// Constants
const ALARM_NAME = 'autoLock';
const LOCK_TIMEOUT_MINUTES = 15;

// Initialize Auto-lock on startup
chrome.runtime.onStartup.addListener(() => {
    clearSessionKey(); // Ensure clean slate
});

// Alarm Listener
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === ALARM_NAME) {
        console.log('Auto-lock triggered');
        await clearSessionKey();
        chrome.action.setBadgeText({ text: 'LOCK' });
        chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
    }
});

// Message Listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'resetAutoLock') {
        chrome.alarms.create(ALARM_NAME, { delayInMinutes: LOCK_TIMEOUT_MINUTES });
        chrome.action.setBadgeText({ text: '' }); // Clear lock badge
        sendResponse({ status: 'timer_reset' });
    } else if (request.action === 'lockNow') {
        clearSessionKey().then(() => {
            chrome.alarms.clear(ALARM_NAME);
            chrome.action.setBadgeText({ text: 'LOCK' });
            sendResponse({ status: 'locked' });
        });
        return true; // Async response
    } else if (request.action === 'find_credentials') {
        handleFindCredentials(request.domain).then(sendResponse);
        return true; // Async response
    } else if (request.action === 'save_credentials') {
        handleSaveCredentials(request.data).then(sendResponse);
        return true; // Async response
    }
});

import { updateVault } from '../lib/vault';

async function handleSaveCredentials(creds) {
    try {
        const keyJwk = await loadSessionKey();
        if (!keyJwk) {
            return { error: 'locked' };
        }

        const vault = await getVault(keyJwk);
        let entries = vault && vault.entries ? [...vault.entries] : [];

        // Check if exists?
        // Simple logic: Append new entry.
        // Enhanced: Check for duplicate username/url.

        const newEntry = {
            id: crypto.randomUUID(),
            title: creds.title || (new URL(creds.url)).hostname,
            username: creds.username,
            password: creds.password,
            url: creds.url,
            notes: 'Autosaved by CipherKeep',
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        entries.push(newEntry);

        await updateVault(keyJwk, { entries });

        return { success: true };
    } catch (err) {
        console.error('Save Credentials Error', err);
        return { error: err.message };
    }
}

async function handleFindCredentials(domain) {
    try {
        const keyJwk = await loadSessionKey();
        if (!keyJwk) {
            return { error: 'locked' };
        }

        const vault = await getVault(keyJwk);
        if (!vault || !vault.entries) {
            return { entries: [] };
        }

        // Domain Matching Logic
        const matches = vault.entries.filter(entry => {
            if (!entry.url) return false;
            try {
                // Simple inclusion check or hostname check
                // url: https://google.com/login -> hostname: google.com
                // domain: accounts.google.com

                // Allow subdomain matching:
                // If entry.url contains domain OR domain contains entry.url's hostname
                const entryUrl = new URL(entry.url.startsWith('http') ? entry.url : `https://${entry.url}`);
                const entryHost = entryUrl.hostname;

                return domain.includes(entryHost) || entryHost.includes(domain);
            } catch (e) {
                // If invalid URL in vault, skip
                return false;
            }
        });

        // Return sensitive data? 
        // Security Risk: If a malicious site frames this, can they steal credentials?
        // Content script is isolated. But we should be careful.
        // For MVP, we pass it back. Real extensions use more complex verification (Wait for user interaction).
        // Since we require USER CLICK on the icon to trigger this, it's safer.

        return { entries: matches };
    } catch (err) {
        console.error('Find Credentials Error', err);
        return { error: err.message };
    }
}
