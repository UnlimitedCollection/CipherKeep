import { useState } from 'react';

export default function PasswordGenerator({ onSelect }) {
    const [length, setLength] = useState(16);
    const [options, setOptions] = useState({
        upper: true,
        lower: true,
        numbers: true,
        symbols: true
    });
    const [generated, setGenerated] = useState('');

    const generate = () => {
        const chars = {
            upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            lower: 'abcdefghijklmnopqrstuvwxyz',
            numbers: '0123456789',
            symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
        };

        let charSet = '';
        if (options.upper) charSet += chars.upper;
        if (options.lower) charSet += chars.lower;
        if (options.numbers) charSet += chars.numbers;
        if (options.symbols) charSet += chars.symbols;

        if (!charSet) return;

        let result = '';
        const array = new Uint32Array(length);
        window.crypto.getRandomValues(array);

        for (let i = 0; i < length; i++) {
            result += charSet[array[i] % charSet.length];
        }
        setGenerated(result);
    };

    // Generate on mount or change
    useState(() => { generate() }, [length, options]);

    return (
        <div className="card p-3 mt-2" style={{ background: 'rgba(0,0,0,0.2)' }}>
            <div className="flex-row justify-between mb-2">
                <h3 className="text-sm font-bold text-muted">GENERATOR</h3>
            </div>

            <div className="flex-row gap-2 mb-3">
                <input
                    className="input-field text-center font-mono"
                    value={generated}
                    readOnly
                />
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={generate}
                    title="Regenerate"
                >
                    🔄
                </button>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onSelect(generated)}
                >
                    Use
                </button>
            </div>

            <div className="flex-col gap-2">
                <div className="flex-row justify-between items-center text-sm">
                    <span>Length: {length}</span>
                    <input
                        type="range"
                        min="8"
                        max="64"
                        value={length}
                        onChange={e => {
                            setLength(parseInt(e.target.value));
                            generate(); // Explicit trigger needed if useEffect dep doesn't catch immediately relative to this render cycle (it will, but simpler)
                        }}
                    />
                </div>
                <div className="flex-row justify-between gap-2 text-sm">
                    <label className="flex-row gap-1">
                        <input type="checkbox" checked={options.upper} onChange={e => setOptions({ ...options, upper: e.target.checked })} /> A-Z
                    </label>
                    <label className="flex-row gap-1">
                        <input type="checkbox" checked={options.lower} onChange={e => setOptions({ ...options, lower: e.target.checked })} /> a-z
                    </label>
                    <label className="flex-row gap-1">
                        <input type="checkbox" checked={options.numbers} onChange={e => setOptions({ ...options, numbers: e.target.checked })} /> 0-9
                    </label>
                    <label className="flex-row gap-1">
                        <input type="checkbox" checked={options.symbols} onChange={e => setOptions({ ...options, symbols: e.target.checked })} /> #$%
                    </label>
                </div>
            </div>
        </div>
    );
}
