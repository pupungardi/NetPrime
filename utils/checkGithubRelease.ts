// The app's GitHub repo: release checks, in-app updates and the "Star" / "View on GitHub" links
export const GITHUB_OWNER = "pupungardi";
export const GITHUB_REPO = "NetPrime";
export const GITHUB_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;

export type GithubRelease = {
    isNewer: boolean;
    latestVersion?: string;
    htmlUrl?: string;
    body?: string;
    /** Direct download for the APK attached to the release, when there is one. */
    apkUrl?: string;
    apkSize?: number;
};

export async function checkGithubRelease(
    owner: string,
    repo: string,
    currentVersion: string
): Promise<GithubRelease> {
    try {
        const res = await fetch(
            `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
            {
                headers: { accept: "application/vnd.github.v3+json" },
            }
        );
        if (!res.ok) return { isNewer: false };
        const json = await res.json();
        const latestTag: string = (json.tag_name || json.name || "").toString();
        const htmlUrl: string | undefined = json.html_url;
        const body: string | undefined = json.body;

        const assets: any[] = Array.isArray(json.assets) ? json.assets : [];
        const apk = assets.find(
            (a) => typeof a?.name === "string" && a.name.toLowerCase().endsWith(".apk")
        );
        const apkUrl: string | undefined = apk?.browser_download_url;
        const apkSize: number | undefined = typeof apk?.size === "number" ? apk.size : undefined;

        const normalize = (v: string) => v.replace(/^v/i, "").split(".").map(n => parseInt(n || "0", 10));
        const a = normalize(latestTag);
        const b = normalize(currentVersion);
        for (let i = 0; i < Math.max(a.length, b.length); i++) {
            const av = a[i] || 0;
            const bv = b[i] || 0;
            if (av > bv) return { isNewer: true, latestVersion: latestTag, htmlUrl, body, apkUrl, apkSize };
            if (av < bv) return { isNewer: false, latestVersion: latestTag, htmlUrl, body, apkUrl, apkSize };
        }
        return { isNewer: false, latestVersion: latestTag, htmlUrl, body, apkUrl, apkSize };
    } catch {
        return { isNewer: false };
    }
}

/** GitHub release notes are Markdown; strip the syntax so they read well as plain text. */
export function formatReleaseNotes(body?: string, maxLength = 1200): string {
    if (!body) return "";
    const text = body
        .replace(/\r/g, "")
        .replace(/^#+\s*/gm, "")
        .replace(/^\s*[-*]\s+/gm, "• ")
        .replace(/\*\*|__|`/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
}
