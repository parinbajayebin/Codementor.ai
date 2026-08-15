import { ArrowUpRight, BookOpen, Braces, FolderGit2, MessagesSquare } from 'lucide-react';

const navigation = [
  { id: 'ingest', label: 'Repositories', icon: FolderGit2 },
  { id: 'chat', label: 'Ask the codebase', icon: MessagesSquare },
  { id: 'onboarding', label: 'Onboarding', icon: BookOpen },
];

export default function Navbar({ tab, setTab, online, activeRepo, repos, setActiveRepo }) {
  return (
    <header className="workspace-header">
      <div className="workspace-width">
        <div className="header-row">
          <button className="brand" onClick={() => setTab('ingest')}>
            <span className="brand-icon"><Braces size={21} /></span>
            <span>CodeMentor<span className="brand-accent"> AI</span></span>
          </button>
          <div className="header-actions">
            <span className="connection" role="status">
              <span className={online ? 'connection-dot online' : 'connection-dot'} />
              {online === null ? 'Connecting to API' : online ? 'API connected' : 'API unavailable'}
            </span>
            <a href="https://github.com/parinbajayebin/Codementor.ai" target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
        <div className="nav-row">
          <nav className="workspace-nav" aria-label="Workspace">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                <Icon size={16} /> {label}
              </button>
            ))}
          </nav>
          {repos.length > 0 && (
            <select aria-label="Active repository" className="repository-select" value={activeRepo?.repo_id ?? ''}
              onChange={(event) => setActiveRepo(repos.find((repo) => repo.repo_id === event.target.value))}>
              {repos.map((repo) => <option value={repo.repo_id} key={repo.repo_id}>{repo.github_url?.replace('https://github.com/', '') || repo.repo_id}</option>)}
            </select>
          )}
        </div>
      </div>
    </header>
  );
}
