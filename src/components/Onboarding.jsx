import { useState } from 'react';
import { generateSalt, deriveKey, encryptData, bufferToHex, exportKey } from '../lib/crypto';
import { saveVault, saveSessionKey } from '../lib/store';

export default function Onboarding({ onComplete }) {
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleCreate = async (e) => {
        e.preventDefault();
        setError('');

        if (password.length < 8) {
            setError('Password must be at least 8 characters long.');
            return;
        }
        if (password !== confirm) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);

        try {
            // 1. Generate Salt
            const salt = generateSalt();

            // 2. Derive Key
            const key = await deriveKey(password, salt);

            // 3. Encrypt Empty Vault
            const initialVault = { entries: [], settings: {} };
            const { ciphertext, iv } = await encryptData(key, initialVault);

            // 4. Save to Storage (Convert buffers to hex/array for storage if needed, 
            //    but chrome.storage supports keeping unit8arrays usually, 
            //    however JSON serialization is safer for cross-context).
            //    Our crypto helper bufferToHex is useful here.

            const vaultData = {
                salt: bufferToHex(salt),
                iv: bufferToHex(iv),
                ciphertext: bufferToHex(ciphertext)
            };

            await saveVault(vaultData);

            // 5. Save Session Key (Auto-login)
            const keyJwk = await exportKey(key);
            await saveSessionKey(keyJwk);

            onComplete();
        } catch (err) {
            console.error(err);
            setError('Failed to create vault. ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="center h-full flex-col gap-4 p-4">
            <div className="text-center">
                <h1>Welcome to CipherKeep</h1>
                <p className="text-muted">Secure, offline password manager.</p>
            </div>

            <div className="card w-full">
                <h2 className="mb-4">Create New Vault</h2>
                <form onSubmit={handleCreate} className="flex-col gap-4">
                    <div className="input-group">
                        <label className="input-label">Master Password</label>
                        <input
                            type="password"
                            className="input-field"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            autoFocus
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">Confirm Password</label>
                        <input
                            type="password"
                            className="input-field"
                            value={confirm}
                            onChange={(e) => setConfirm(e.target.value)}
                            placeholder="Re-enter password"
                        />
                    </div>

                    {error && <div className="text-danger text-sm">{error}</div>}

                    <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                        {loading ? 'Creating...' : 'Create Vault'}
                    </button>
                </form>
            </div>

            <p className="text-muted text-xs text-center mt-4">
                Your password decrypts your vault. If you lose it, your data is lost forever.
            </p>
        </div>
    );
}
