/**
 * CipherKeep Storage Layer
 * Abstraction over chrome.storage.local
 */

const VAULT_KEY = 'cipherkeep_vault';
const SESSION_KEY = 'cipherkeep_master_key';

/**
 * Save encrypted vault data.
 * @param {object} encryptedVault - { ciphertext: hex, iv: hex, salt: hex }
 */
export const saveVault = async (encryptedVault) => {
    return new Promise((resolve, reject) => {
        chrome.storage.local.set({ [VAULT_KEY]: encryptedVault }, () => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve();
            }
        });
    });
};

/**
 * Load encrypted vault data.
 * @returns {Promise<object|null>} - { ciphertext: hex, iv: hex, salt: hex } or null
 */
export const loadVault = async () => {
    return new Promise((resolve, reject) => {
        chrome.storage.local.get([VAULT_KEY], (result) => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve(result[VAULT_KEY] || null);
            }
        });
    });
};

/**
 * Clear vault (for factory reset or debug).
 */
export const clearVault = async () => {
    return new Promise((resolve, reject) => {
        chrome.storage.local.remove([VAULT_KEY], () => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve();
            }
        });
    });
};

/**
 * Save master key to session storage (RAM, cleared on close).
 * @param {string} keyJson - JWK or raw key string
 */
export const saveSessionKey = async (keyJson) => {
    return new Promise((resolve, reject) => {
        chrome.storage.session.set({ [SESSION_KEY]: keyJson }, () => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve();
            }
        });
    });
};

/**
 * Load master key from session storage.
 * @returns {Promise<string|null>}
 */
export const loadSessionKey = async () => {
    return new Promise((resolve, reject) => {
        chrome.storage.session.get([SESSION_KEY], (result) => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve(result[SESSION_KEY] || null);
            }
        });
    });
};

/**
 * Clear master key from session (Lock).
 */
export const clearSessionKey = async () => {
    return new Promise((resolve, reject) => {
        chrome.storage.session.remove([SESSION_KEY], () => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve();
            }
        });
    });
};
