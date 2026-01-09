import { useState, useEffect, useMemo } from 'react';
import zxcvbn from 'zxcvbn';

export default function Health({ entries, onBack }) {
    const [analysis, setAnalysis] = useState(null);

    useEffect(() => {
        // Run analysis
        const reusedMap = {};
        const weak = [];
        const old = [];
        const reused = [];

        const now = Date.now();
        const ninetyDays = 90 * 24 * 60 * 60 * 1000;

        entries.forEach(entry => {
            // Reused
            if (reusedMap[entry.password]) {
                reusedMap[entry.password].push(entry);
            } else {
                reusedMap[entry.password] = [entry];
            }

            // Weak
            const result = zxcvbn(entry.password);
            if (result.score < 3) {
                weak.push({ ...entry, score: result.score });
            }

            // Old
            if (entry.updatedAt && (now - entry.updatedAt > ninetyDays)) {
                old.push(entry);
            }
        });

        // Filter Reused
        Object.values(reusedMap).forEach(list => {
            if (list.length > 1) {
                reused.push(...list);
            }
        });

        setAnalysis({ weak, reused, old });

    }, [entries]);

    if (!analysis) return <div className="p-4 text-center">Analyzing vault...</div>;

    const healthScore = Math.max(0, 100 - (analysis.weak.length * 10) - (analysis.reused.length * 5) - (analysis.old.length * 2));

    return (
        <div className="flex-col h-full bg-app animate-fade-in">
            <header className="flex-row items-center p-4 border-b gap-2 card rounded-b-none border-t-0 border-l-0 border-r-0">
                <button className="btn btn-ghost p-2" onClick={onBack}>←</button>
                <h2 className="text-primary">Security Audit</h2>
            </header>

            <main className="p-4 flex-col gap-4 overflow-y-auto" style={{ flex: 1 }}>

                {/* Score Card */}
                <div className="card text-center p-6">
                    <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>VAULT HEALTH</div>
                    <div style={{
                        fontSize: '48px',
                        fontWeight: 'bold',
                        color: healthScore > 80 ? 'var(--success)' : healthScore > 50 ? 'var(--warning)' : 'var(--danger)',
                        textShadow: '0 0 20px currentColor'
                    }}>
                        {healthScore}%
                    </div>
                </div>

                {/* Categories */}
                <div className="flex-col gap-3">

                    {/* Weak Passwords */}
                    <div className="card">
                        <h3 className="text-danger flex-row gap-2 mb-2">
                            <span>⚠️</span> Weak Passwords ({analysis.weak.length})
                        </h3>
                        {analysis.weak.length === 0 ? <p className="text-muted text-sm">No weak passwords found.</p> : (
                            <div className="flex-col gap-2">
                                {analysis.weak.map(e => (
                                    <div key={e.id} className="flex-row justify-between text-sm p-2 bg-input rounded-md">
                                        <span className="truncate">{e.title}</span>
                                        <span className="text-danger font-bold">Score: {e.score}/4</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Reused Passwords */}
                    <div className="card">
                        <h3 className="text-warning flex-row gap-2 mb-2">
                            <span>🔁</span> Reused Passwords ({analysis.reused.length})
                        </h3>
                        {analysis.reused.length === 0 ? <p className="text-muted text-sm">No reused passwords.</p> : (
                            <div className="flex-col gap-2">
                                {analysis.reused.map(e => (
                                    <div key={e.id} className="flex-row justify-between text-sm p-2 bg-input rounded-md">
                                        <span className="truncate">{e.title}</span>
                                        <span className="text-muted truncate" style={{ maxWidth: '100px' }}>{e.username}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Old Passwords */}
                    <div className="card">
                        <h3 className="text-muted flex-row gap-2 mb-2">
                            <span>📅</span> Old Passwords (>90 days) ({analysis.old.length})
                        </h3>
                        {analysis.old.length === 0 ? <p className="text-muted text-sm">All passwords are fresh.</p> : (
                            <div className="flex-col gap-2">
                                {analysis.old.map(e => (
                                    <div key={e.id} className="flex-row justify-between text-sm p-2 bg-input rounded-md">
                                        <span className="truncate">{e.title}</span>
                                        <span className="text-muted">{new Date(e.updatedAt).toLocaleDateString()}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                </div>
            </main>
        </div>
    );
}
