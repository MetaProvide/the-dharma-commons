import { useEffect, useId, useState } from 'react';
import { sha256Hex } from '../../lib/sha256';

export interface FingerprintMessages {
    teaser_original: string;
    teaser_yours: string;
    teaser_match: string;
    teaser_differs: string;
    teaser_edit_label: string;
    teaser_fingerprint: string;
    teaser_bytes: string;
}

interface Props {
    line: string;
    /** SHA-256 of `line`, computed at build time so the page reads fully without scripting. */
    lineHash: string;
    messages: FingerprintMessages;
}

const encoder = new TextEncoder();

/**
 * A SHA-256 fingerprint set as a fixed 4 x 16 grid, so it never reflows with the screen.
 * Against another fingerprint, every character that differs is marked.
 */
function FingerprintGrid({ hash, against, label }: { hash: string; against?: string; label: string }) {
    const cells = Array.from({ length: 64 }, (_, position) => ({
        position,
        char: hash[position] ?? '',
        differs: against !== undefined && against[position] !== hash[position],
    }));
    return (
        <figure className="fcard__print">
            <figcaption>{label}</figcaption>
            <span className="visually-hidden">{hash}</span>
            <code className="fgrid" aria-hidden="true">
                {cells.map((cell) => (
                    <span key={cell.position} data-diff={cell.differs ? 'true' : 'false'}>
                        {cell.char}
                    </span>
                ))}
            </code>
        </figure>
    );
}

/**
 * Two copies of one real transcript line, each shown as a sealed file: the recorded one
 * and an editable one. The visitor's browser fingerprints their copy on every keystroke.
 */
export default function FingerprintDemo({ line, lineHash, messages }: Props) {
    const [copy, setCopy] = useState(line);
    const [copyHash, setCopyHash] = useState(lineHash);
    const editId = useId();

    useEffect(() => {
        let cancelled = false;
        sha256Hex(encoder.encode(copy)).then((hash) => {
            if (!cancelled) {
                setCopyHash(hash);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [copy]);

    const matches = copyHash === lineHash;
    const bytes = (text: string) => messages.teaser_bytes.replace('{count}', String(encoder.encode(text).length));

    return (
        <div className="fcards" data-testid="fingerprint-demo">
            <article className="fcard" aria-labelledby={`${editId}-original`}>
                <header className="fcard__head">
                    <h3 id={`${editId}-original`}>{messages.teaser_original}</h3>
                    <span className="fcard__meta">{bytes(line)}</span>
                </header>
                <p className="fcard__line">{line}</p>
                <FingerprintGrid hash={lineHash} label={messages.teaser_fingerprint} />
                <footer className="fcard__foot">
                    <span className="tag tag--in">{messages.teaser_match}</span>
                </footer>
            </article>

            <article className="fcard fcard--yours" aria-labelledby={`${editId}-yours`}>
                <header className="fcard__head">
                    <h3 id={`${editId}-yours`}>{messages.teaser_yours}</h3>
                    <span className="fcard__meta">{bytes(copy)}</span>
                </header>
                <label className="visually-hidden" htmlFor={editId}>
                    {messages.teaser_edit_label}
                </label>
                <textarea
                    id={editId}
                    className="fcard__line fcard__edit"
                    rows={2}
                    spellCheck={false}
                    value={copy}
                    onChange={(event) => setCopy(event.target.value)}
                    data-testid="fingerprint-input"
                />
                <FingerprintGrid hash={copyHash} against={lineHash} label={messages.teaser_fingerprint} />
                <footer className="fcard__foot" role="status" aria-live="polite" data-testid="fingerprint-status">
                    <span className={matches ? 'tag tag--in' : 'tag tag--out'}>
                        {matches ? messages.teaser_match : messages.teaser_differs}
                    </span>
                </footer>
            </article>
        </div>
    );
}
