import { clearSessionKey } from '../lib/store';

// Constants
const ALARM_NAME = 'autoLock';
const AUTO_LOCK_DELAY_MINUTES = 15; // Default, can be configurable

// Initialize alarm on startup (optional, or wait for unlock)
chrome.runtime.onStartup.addListener(() => {
    clearSessionKey(); // Ensure locked on startup
});

// Alarm handler
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === ALARM_NAME) {
        console.log('Auto-lock triggered');
        await clearSessionKey();
        // Optional: Notify popup or update badge
        chrome.action.setBadgeText({ text: 'LOCK' });
        chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
    }
});

/**
 * Message handler for 'keepAlive' or 'resetTimer'
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'resetAutoLock') {
        chrome.alarms.create(ALARM_NAME, { delayInMinutes: AUTO_LOCK_DELAY_MINUTES });
        chrome.action.setBadgeText({ text: '' }); // Clear lock badge
        sendResponse({ status: 'timer_reset' });
    } else if (message.action === 'lockNow') {
        clearSessionKey().then(() => {
            chrome.alarms.clear(ALARM_NAME);
            chrome.action.setBadgeText({ text: 'LOCK' });
            sendResponse({ status: 'locked' });
        });
        return true; // async response
    }
});
