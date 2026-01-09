import { useState } from 'react';
import { deriveKey, decryptData, hexToBuffer, exportKey } from '../lib/crypto';
import { loadVault, saveSessionKey } from '../lib/store';

export default function Unlock({ onUnlock }) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleUnlock = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            // 1. Load Vault Metadata
            const vaultData = await loadVault();
            if (!vaultData) {
                throw new Error('No vault found.');
            }

            const { salt, iv, ciphertext } = vaultData;

            // 2. Derive Key
            const key = await deriveKey(password, hexToBuffer(salt));

            // 3. Attempt Decryption
            // If password is wrong, this will throw
            await decryptData(key, hexToBuffer(ciphertext), hexToBuffer(iv));

            // 4. Success - Save Session Key
            const keyJwk = await exportKey(key);
            await saveSessionKey(keyJwk);

            onUnlock();
        } catch (err) {
            console.error(err);
            setError('Invalid password.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="center h-full flex-col gap-4 p-4">
            <div className="text-center mb-4">
                <div className="icon-lock mx-auto mb-2 text-primary" style={{ fontSize: '32px' }}>🔒</div>
                <h1>Unlock Vault</h1>
            </div>

            <div className="card w-full">
                <form onSubmit={handleUnlock} className="flex-col gap-4">
                    <div className="input-group">
                        <label className="input-label">Master Password</label>
                        <input
                            type="password"
                            className="input-field"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            autoFocus
                        />
                    </div>

                    {error && <div style={{ color: 'var(--danger)', fontSize: '14px' }}>{error}</div>}

                    <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                        {loading ? 'Unlocking...' : 'Unlock'}
                    </button>
                </form>
            </div>
        </div>
    );
}
