import { useState, useEffect, useMemo } from 'react';
import { loadSessionKey, clearSessionKey, loadVault, saveVault } from '../lib/store';
import { getVault, updateVault } from '../lib/vault';
import PasswordGenerator from './PasswordGenerator';
import Health from './Health';

export default function Dashboard({ onLock }) {
    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddForm, setShowAddForm] = useState(false);
    const [showHealth, setShowHealth] = useState(false);

    // Form State
    const [newEntry, setNewEntry] = useState({ title: '', username: '', password: '', url: '', notes: '' });
    const [showGenerator, setShowGenerator] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const keyJwk = await loadSessionKey();
            if (!keyJwk) {
                onLock();
                return;
            }
            const vault = await getVault(keyJwk);
            if (vault && vault.entries) {
                setEntries(vault.entries);
            }
        } catch (err) {
            console.error('Failed to load vault', err);
            // Maybe onLock()?
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newEntry.title || !newEntry.password) return;

        try {
            setLoading(true);
            const keyJwk = await loadSessionKey();

            const entry = {
                id: crypto.randomUUID(),
                ...newEntry,
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            const updatedEntries = [...entries, entry];

            // Update Vault
            await updateVault(keyJwk, { entries: updatedEntries });

            setEntries(updatedEntries);
            setNewEntry({ title: '', username: '', password: '', url: '', notes: '' });
            setShowAddForm(false);
            setShowGenerator(false);
        } catch (err) {
            console.error('Failed to save entry', err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure?')) return;
        try {
            setLoading(true);
            const keyJwk = await loadSessionKey();
            const updatedEntries = entries.filter(e => e.id !== id);
            await updateVault(keyJwk, { entries: updatedEntries });
            setEntries(updatedEntries);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    const copyToClipboard = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            // Auto clear after 30s
            setTimeout(() => {
                navigator.clipboard.writeText(' ');
            }, 30000);
        } catch (err) {
            console.error('Copy failed', err);
        }
    }

    // Export Vault
    const handleExport = async () => {
        try {
            setLoading(true);
            const vaultData = await loadVault();
            if (!vaultData) return;

            const blob = new Blob([JSON.stringify(vaultData)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `cipherkeep_backup_${new Date().toISOString().slice(0, 10)}.enc`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Export failed', err);
        } finally {
            setLoading(false);
        }
    };

    // Import Vault (Replace)
    const handleImport = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!confirm('This will replace your current vault. Ensure you have a backup. Continue?')) {
            e.target.value = null;
            return;
        }

        try {
            setLoading(true);
            const text = await file.text();
            const importedVault = JSON.parse(text);

            // Validate structure
            if (!importedVault.salt || !importedVault.iv || !importedVault.ciphertext) {
                throw new Error('Invalid vault file format.');
            }

            await saveVault(importedVault);
            alert('Vault imported successfully. Please unlock again.');
            onLock(); // Force re-login with new vault logic
        } catch (err) {
            console.error('Import failed', err);
            alert('Import failed: ' + err.message);
        } finally {
            setLoading(false);
            e.target.value = null;
        }
    };

    const filteredEntries = useMemo(() => {
        return entries.filter(e =>
            e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            e.username.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [entries, searchTerm]);

    if (showHealth) {
        return <Health entries={entries} onBack={() => setShowHealth(false)} />;
    }

    return (
        <div className="flex-col h-full">
            {/* Header */}
            <header className="flex-col p-4 border-b gap-2 card" style={{ borderRadius: 0, borderLeft: 0, borderRight: 0, borderTop: 0 }}>
                <div className="flex-row justify-between">
                    <h2 className="text-primary" style={{ fontSize: '22px' }}>CipherKeep</h2>
                    <div className="flex-row gap-2">
                        <button className="btn btn-secondary" onClick={() => {
                            setShowAddForm(!showAddForm);
                            setShowGenerator(false);
                        }}>
                            {showAddForm ? 'Cancel' : 'Add New'}
                        </button>
                        <button className="btn btn-ghost" onClick={onLock}>Lock</button>
                    </div>
                </div>
                {/* Tools Bar (Export/Import) */}
                {!showAddForm && (
                    <div className="flex-row gap-2 justify-end">
                        <button className="btn btn-ghost text-xs p-1" onClick={() => setShowHealth(true)} title="Security Audit" style={{ color: 'var(--warning)' }}>🛡️ Audit</button>
                        <button className="btn btn-ghost text-xs p-1" onClick={handleExport} title="Export Encrypted Backup">⬇️ Backup</button>
                        <label className="btn btn-ghost text-xs p-1 cursor-pointer" title="Import Encrypted Backup">
                            ⬆️ Restore
                            <input type="file" accept=".enc,.json" className="hidden" style={{ display: 'none' }} onChange={handleImport} />
                        </label>
                    </div>
                )}
            </header>

            {/* Main Content */}
            <main className="p-4 flex-col gap-4 overflow-y-auto" style={{ flex: 1 }}>

                {/* Search */}
                {!showAddForm && (
                    <input
                        type="text"
                        className="input-field"
                        placeholder="Search vault..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                )}

                {/* Add Form */}
                {showAddForm && (
                    <div className="card animate-fade-in">
                        <form onSubmit={handleAdd} className="flex-col gap-3">
                            <input className="input-field" placeholder="Title (e.g. Google)" value={newEntry.title} onChange={e => setNewEntry({ ...newEntry, title: e.target.value })} autoFocus required />
                            <input className="input-field" placeholder="Username / Email" value={newEntry.username} onChange={e => setNewEntry({ ...newEntry, username: e.target.value })} />

                            <div className="flex-col gap-2">
                                <div className="flex-row gap-2">
                                    <input className="input-field" type="password" placeholder="Password" value={newEntry.password} onChange={e => setNewEntry({ ...newEntry, password: e.target.value })} required />
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowGenerator(!showGenerator)}>🎲</button>
                                </div>
                                {showGenerator && (
                                    <PasswordGenerator onSelect={(pwd) => {
                                        setNewEntry({ ...newEntry, password: pwd });
                                        // setShowGenerator(false); // keep open for variants?
                                    }} />
                                )}
                            </div>

                            <input className="input-field" placeholder="Website URL" value={newEntry.url} onChange={e => setNewEntry({ ...newEntry, url: e.target.value })} />
                            <textarea className="input-field" placeholder="Notes (optional)" value={newEntry.notes} onChange={e => setNewEntry({ ...newEntry, notes: e.target.value })} rows={2} />
                            <button className="btn btn-primary w-full" type="submit" disabled={loading}>Save Entry</button>
                        </form>
                    </div>
                )}

                {/* List */}
                <div className="flex-col gap-2">
                    {loading && !entries.length ? <p className="text-center text-muted">Loading...</p> : null}

                    {!loading && filteredEntries.length === 0 && !showAddForm && (
                        <div className="text-center text-muted mt-8">
                            <p>No passwords found.</p>
                            <button className="btn btn-ghost text-primary mt-2" onClick={() => setShowAddForm(true)}>Add your first password</button>
                        </div>
                    )}

                    {filteredEntries.map(entry => (
                        <div key={entry.id} className="card flex-row justify-between items-center p-3">
                            <div className="flex-col" style={{ overflow: 'hidden' }}>
                                <strong className="text-main truncate">{entry.title}</strong>
                                <span className="text-muted text-sm truncate">{entry.username}</span>
                            </div>
                            <div className="flex-row gap-2">
                                <button className="btn btn-ghost p-2" title="Copy Username" onClick={() => copyToClipboard(entry.username)}>👤</button>
                                <button className="btn btn-ghost p-2" title="Copy Password" onClick={() => copyToClipboard(entry.password)}>🔑</button>
                                <button className="btn btn-ghost p-2 text-danger" title="Delete" onClick={() => handleDelete(entry.id)}>🗑️</button>
                            </div>
                        </div>
                    ))}
                </div>
            </main>
        </div>
    );
}
