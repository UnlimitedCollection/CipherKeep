import { importKey, encryptData, decryptData, hexToBuffer, bufferToHex, generateSalt } from './crypto';
import { loadVault, saveVault } from './store';

/**
 * Retrieves and decrypts the vault using the session key.
 * @param {JsonWebKey} sessionKeyJwk 
 * @returns {Promise<object>} Vault data { entries: [], settings: {} }
 */
export const getVault = async (sessionKeyJwk) => {
    if (!sessionKeyJwk) throw new Error('Session key missing');

    // 1. Import Key
    const key = await importKey(sessionKeyJwk);

    // 2. Load Encrypted Vault
    const storedVault = await loadVault();
    if (!storedVault) return null;

    const { ciphertext, iv } = storedVault;

    // 3. Decrypt
    const vaultData = await decryptData(
        key,
        hexToBuffer(ciphertext),
        hexToBuffer(iv)
    );

    return vaultData;
};

/**
 * Encrypts and saves the vault using the session key.
 * @param {JsonWebKey} sessionKeyJwk 
 * @param {object} vaultData 
 */
export const updateVault = async (sessionKeyJwk, vaultData) => {
    if (!sessionKeyJwk) throw new Error('Session key missing');

    // 1. Import Key
    const key = await importKey(sessionKeyJwk);

    // 2. Encrypt
    const { ciphertext, iv } = await encryptData(key, vaultData);

    // 3. Load existing salt (we don't rotate salt/key on every save, strictly speaking, 
    //    but we could. For now, preserve salt to avoid re-deriving master key issues 
    //    if we were deriving from password, but here we are using the session key which IS the master key).
    //    Wait, the session key IS the AES key derived from password+salt. 
    //    We must keep the SAME salt in storage so the password still works next time.
    const storedVault = await loadVault();
    const salt = storedVault ? storedVault.salt : bufferToHex(generateSalt()); // Fallback (shouldn't happen on update)

    // 4. Save
    await saveVault({
        salt: salt,
        iv: bufferToHex(iv),
        ciphertext: bufferToHex(ciphertext)
    });
};
