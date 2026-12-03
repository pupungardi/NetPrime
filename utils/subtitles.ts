// Subtitles from Stremio addons are plain SRT or WebVTT files at a URL.
// expo-video can't load external subtitle files, so NetPrime parses them and
// draws the active line over the video itself.

export interface Cue {
    start: number; // seconds
    end: number;
    text: string;
}

const TIME = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;

function toSeconds(stamp: string): number | null {
    const m = TIME.exec(stamp);
    if (!m) return null;
    const ms = Number(m[4].padEnd(3, "0"));
    return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + ms / 1000;
}

function clean(text: string): string {
    return text
        .replace(/<[^>]+>/g, "") // <i>, <font …>, <c.color>
        .replace(/\{\\[^}]*\}/g, "") // {\an8}
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .trim();
}

/** Parses SRT or WebVTT text into time-ordered cues. Unreadable blocks are skipped. */
export function parseSubtitles(raw: string): Cue[] {
    const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const cues: Cue[] = [];
    for (const block of text.split(/\n{2,}/)) {
        const lines = block.split("\n");
        const at = lines.findIndex((l) => l.includes("-->"));
        if (at === -1) continue;
        const [a, b] = lines[at].split("-->");
        const start = toSeconds(a ?? "");
        const end = toSeconds((b ?? "").trim().split(/\s+/)[0] ?? "");
        if (start === null || end === null || end <= start) continue;
        const body = clean(lines.slice(at + 1).join("\n"));
        if (body) cues.push({ start, end, text: body });
    }
    return cues.sort((x, y) => x.start - y.start);
}

/** The cue showing at time `t`, or null. Cues are sorted, so this is a binary search. */
export function cueAt(cues: Cue[], t: number): Cue | null {
    let lo = 0;
    let hi = cues.length - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const c = cues[mid];
        if (t < c.start) hi = mid - 1;
        else if (t > c.end) lo = mid + 1;
        else return c;
    }
    return null;
}
