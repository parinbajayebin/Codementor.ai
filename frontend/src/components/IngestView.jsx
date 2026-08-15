import { useState } from 'react';
import { ArrowRight, CirclePlus, Database, FolderGit2, GitBranch, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { api } from '../services/api';

const example = 'https://github.com/pallets/itsdangerous';
const repoUrlPattern = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)$/;

export default function IngestView({ repos, fetchRepos, setActiveRepo, setTab, showToast }) {
  const [url, setUrl] = useState('');
  const [progress, setProgress] = useState('');
  const [loading, setLoading] = useState(false);

  async function indexRepository(target) {
    if (loading) return;
    const cleanUrl = target.trim().replace(/\/+$/, '').replace(/\.git$/, '');
    const match = cleanUrl.match(repoUrlPattern);
    if (!match) {
      showToast('Enter a public GitHub repository URL.', 'error');
      return;
    }

    const repoId = `${match[1]}-${match[2]}`.toLowerCase();
    const existing = repos.find((repo) => repo.repo_id === repoId);
    if (existing) {
      setActiveRepo(existing);
      setTab('chat');
      return;
    }

    setLoading(true);
    setProgress('Starting repository indexing…');
    let pending = true;
    const poller = setInterval(async () => {
      try {
        const status = await api.getRepoStatus(repoId);
        if (pending && status.status === 'processing') setProgress(status.message);
      } catch {
        // The worker may not have created the status entry yet.
      }
    }, 3500);

    try {
      const result = await api.ingestRepo(cleanUrl);
      const updated = await fetchRepos();
      setActiveRepo(updated.find((repo) => repo.repo_id === result.repo_id) ?? { ...result, github_url: cleanUrl });
      setProgress('');
      setTab('chat');
      showToast('Repository indexed. You can now ask about its code.', 'success');
    } catch (error) {
      setProgress('');
      showToast(error.message, 'error');
    } finally {
      pending = false;
      clearInterval(poller);
      setLoading(false);
    }
  }

  async function removeRepository(repo) {
    if (!window.confirm(`Remove ${repo.repo_id} and its indexed snippets from this shared workspace?`)) return;
    try {
      await api.deleteRepo(repo.repo_id);
      await fetchRepos();
      showToast('Repository removed.', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  return (
    <div className="repository-workspace">
      <section className="workspace-hero">
        <div>
          <p className="section-kicker">Repository workspace</p>
          <h1>Get oriented in<br className="desktop-break" /> any codebase.</h1>
          <p>Index a public GitHub repository, ask how it works, and open the exact lines behind an answer.</p>
        </div>
        <div className="hero-index">
          <div className="hero-index-icon"><Database size={22} /></div>
          <div><strong>{repos.length}</strong><span>Indexed {repos.length === 1 ? 'repository' : 'repositories'}</span></div>
        </div>
      </section>
      <div className="repository-grid">
        <section className="cyber-card workspace-panel">
          <div className="panel-icon"><CirclePlus size={20} /></div>
          <h2>Add a repository</h2>
          <p className="panel-description">Use the URL of a public GitHub repository.</p>
          <form className="repository-form" onSubmit={(event) => { event.preventDefault(); indexRepository(url); }}>
            <label htmlFor="repository-url">GitHub URL</label>
            <input id="repository-url" className="cyber-input" type="url" value={url}
              disabled={loading} onChange={(event) => setUrl(event.target.value)}
              placeholder="https://github.com/owner/repo" required />
            <button className="cyber-btn cyber-btn-green" disabled={loading}>
              {loading ? <Loader2 size={17} className="animate-spin" /> : <ArrowRight size={17} />}
              {loading ? 'Indexing repository…' : 'Index repository'}
            </button>
          </form>
          {progress ? <p className="index-progress" role="status">{progress} The first run can take a few minutes.</p> : (
            <button className="example-button" disabled={loading} onClick={() => { setUrl(example); indexRepository(example); }}>
              <GitBranch size={15} /> Try pallets/itsdangerous
            </button>
          )}
        </section>
        <section className="cyber-card workspace-panel">
          <div className="panel-heading">
            <div><div className="panel-icon"><FolderGit2 size={20} /></div><h2>Indexed repositories</h2></div>
            <button className="icon-button" type="button" onClick={fetchRepos} aria-label="Refresh repositories" title="Refresh repositories"><RefreshCw size={17} /></button>
          </div>
          {repos.length ? (
            <ul className="repository-list">
              {repos.map((repo) => (
                <li key={repo.repo_id}>
                  <button className="repository-link" onClick={() => { setActiveRepo(repo); setTab('chat'); }}>
                    <FolderGit2 size={19} />
                    <span><strong>{repo.github_url?.replace('https://github.com/', '') || repo.repo_id}</strong><small>{repo.total_files} files · {repo.total_chunks} chunks</small></span>
                    <ArrowRight size={16} />
                  </button>
                  {repo.can_delete && <button className="icon-button remove-repo" onClick={() => removeRepository(repo)} aria-label={`Remove ${repo.repo_id}`}><Trash2 size={16} /></button>}
                </li>
              ))}
            </ul>
          ) : (
            <div className="repository-empty">
              <FolderGit2 size={22} />
              <p>Indexed repositories will appear here.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
