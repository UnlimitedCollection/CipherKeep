/**
 * CipherKeep Cryptography Module
 * Wrapper around Web Crypto API for PBKDF2 and AES-GCM.
 */

// Constants
const PBKDF2_ITERATIONS = 100000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12; // 96 bits for AES-GCM
const KEY_LENGTH_BITS = 256;
const HASH_ALGO = 'SHA-256';

/**
 * Generates a random salt.
 * @returns {Uint8Array}
 */
export const generateSalt = () => {
    return window.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
};

/**
 * Derives a key from a password and salt using PBKDF2.
 * @param {string} password 
 * @param {Uint8Array} salt 
 * @returns {Promise<CryptoKey>}
 */
export const deriveKey = async (password, salt) => {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
        'raw',
        enc.encode(password),
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
    );

    return window.crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: PBKDF2_ITERATIONS,
            hash: HASH_ALGO,
            hash: HASH_ALGO,
        },
        keyMaterial,
        { name: 'AES-GCM', length: KEY_LENGTH_BITS },
        true, // Key MUST be extractable to store in chrome.storage.session
        ['encrypt', 'decrypt']
    );
};

/**
 * Export key to JWK format for storage.
 * @param {CryptoKey} key 
 * @returns {Promise<JsonWebKey>}
 */
export const exportKey = async (key) => {
    return window.crypto.subtle.exportKey('jwk', key);
};

/**
 * Import key from JWK format.
 * @param {JsonWebKey} jwk 
 * @returns {Promise<CryptoKey>}
 */
export const importKey = async (jwk) => {
    return window.crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'AES-GCM', length: KEY_LENGTH_BITS },
        true,
        ['encrypt', 'decrypt']
    );
};

/**
 * Encrypts data using AES-GCM.
 * @param {CryptoKey} key 
 * @param {object|string} data 
 * @returns {Promise<{ciphertext: Uint8Array, iv: Uint8Array}>}
 */
export const encryptData = async (key, data) => {
    const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const enc = new TextEncoder();
    const encodedData = enc.encode(JSON.stringify(data));

    const ciphertext = await window.crypto.subtle.encrypt(
        {
            name: 'AES-GCM',
            iv: iv,
        },
        key,
        encodedData
    );

    return {
        ciphertext: new Uint8Array(ciphertext),
        iv: iv
    };
};

/**
 * Decrypts data using AES-GCM.
 * @param {CryptoKey} key 
 * @param {Uint8Array} ciphertext 
 * @param {Uint8Array} iv 
 * @returns {Promise<any>}
 */
export const decryptData = async (key, ciphertext, iv) => {
    const decrypted = await window.crypto.subtle.decrypt(
        {
            name: 'AES-GCM',
            iv: iv,
        },
        key,
        ciphertext
    );

    const dec = new TextDecoder();
    return JSON.parse(dec.decode(decrypted));
};

/**
 * Converts buffer to hex string (for storage debug/display if needed)
 * @param {Uint8Array} buffer 
 * @returns {string}
 */
export const bufferToHex = (buffer) => {
    return Array.from(buffer)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
};

/**
 * Converts hex string to buffer
 * @param {string} hex 
 * @returns {Uint8Array}
 */
export const hexToBuffer = (hex) => {
    if (!hex) return new Uint8Array(0);
    const pairs = hex.match(/[\da-f]{2}/gi);
    if (!pairs) return new Uint8Array(0);
    return new Uint8Array(pairs.map(h => parseInt(h, 16)));
};
