
import { RepoFileData } from '../types';

const REPO_URL_REGEX = /https?:\/\/github\.com\/([^\/]+)\/([^\/]+)/;
const MAX_FILE_CONTENT_LENGTH = 10000; // Max characters per file
const MAX_TOTAL_FILES = 500; // Max total files to process

interface GitHubFile {
    path: string;
    type: 'blob' | 'tree';
    sha: string;
    size?: number;
}

const parseRepoUrl = (url: string): { owner: string; repo: string } => {
    const match = url.match(REPO_URL_REGEX);
    if (!match) {
        throw new Error("Invalid GitHub repository URL. Format should be: https://github.com/owner/repo");
    }
    return { owner: match[1], repo: match[2] };
};

const fetchFromApi = async (url: string, apiKey: string | null): Promise<any> => {
    const headers: HeadersInit = { 'Accept': 'application/vnd.github.v3+json' };
    if (apiKey) headers['Authorization'] = `token ${apiKey}`;
    
    const response = await fetch(url, { headers });

    if (response.status === 404) throw new Error("Repository not found. Check URL or if it's private.");
    if (response.status === 403) throw new Error("GitHub API rate limit exceeded. Try again later or add a GitHub API key in settings.");
    if (!response.ok) throw new Error(`GitHub API error: ${response.statusText}`);

    return response.json();
};

export const fetchRepoContents = async (repoUrl: string, apiKey: string | null): Promise<RepoFileData> => {
    const { owner, repo } = parseRepoUrl(repoUrl);

    const repoData = await fetchFromApi(`https://api.github.com/repos/${owner}/${repo}`, apiKey);
    const defaultBranch = repoData.default_branch;

    const treeData = await fetchFromApi(`https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`, apiKey);
    
    if (!treeData.tree) throw new Error("Could not fetch repository file tree.");
    
    const allFiles: GitHubFile[] = treeData.tree.filter((f: GitHubFile) => f.type === 'blob');
    const fileMap = new Map<string, string>();
    let warnings = '';

    if (treeData.truncated) {
        warnings += 'Warning: Repository is very large, file list is truncated.\n';
    }
    
    const filesToFetch = allFiles.slice(0, MAX_TOTAL_FILES);
    if(allFiles.length > MAX_TOTAL_FILES) {
        warnings += `Warning: Only processing the first ${MAX_TOTAL_FILES} files out of ${allFiles.length}.\n`;
    }


    const contentPromises = filesToFetch.map(async (file) => {
        if (file.size && file.size > MAX_FILE_CONTENT_LENGTH * 2) {
            fileMap.set(file.path, `(File content skipped, too large: ${file.size} bytes)`);
            return;
        }
        try {
            const fileData = await fetchFromApi(`https://api.github.com/repos/${owner}/${repo}/contents/${file.path}?ref=${defaultBranch}`, apiKey);
            if (fileData.encoding !== 'base64' || !fileData.content) {
                fileMap.set(file.path, `(Content skipped, unsupported encoding: ${fileData.encoding || 'unknown'})`);
                return;
            }
            const content = atob(fileData.content);
            const truncatedContent = content.length > MAX_FILE_CONTENT_LENGTH 
                ? `${content.substring(0, MAX_FILE_CONTENT_LENGTH)}... (truncated)` 
                : content;
            fileMap.set(file.path, truncatedContent);
        } catch (e) {
            console.warn(`Could not fetch content for ${file.path}`, e);
            fileMap.set(file.path, `(Error fetching file content)`);
        }
    });

    await Promise.all(contentPromises);

    return {
        repoName: `${owner}/${repo}`,
        defaultBranch,
        tree: allFiles.map(f => `- ${f.path}`),
        files: fileMap,
        warnings: warnings.trim(),
    };
};
