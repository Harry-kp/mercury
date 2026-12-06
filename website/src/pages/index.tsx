import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import CodeBlock from '@theme/CodeBlock';
import styles from './index.module.css';

const RELEASES = 'https://github.com/Harry-kp/mercury/releases';

function Keys({ keys }: { keys: string[] }): ReactNode {
  return (
    <span className={styles.keys}>
      {keys.map((k) => (
        <kbd key={k}>{k}</kbd>
      ))}
    </span>
  );
}

const FACTS: [string, string][] = [
  ['0.3 s', 'from click to a working window'],
  ['88 MB', 'of memory while it sits open'],
  ['~8 MB', 'one native binary, no runtime'],
];

const NOT_HERE = [
  ['No account', 'Nothing to sign up for or sign in to.'],
  ['No cloud', 'Requests and secrets stay in the folder you opened.'],
  ['No telemetry', 'Mercury makes no network calls except the ones you send.'],
  ['Works offline', 'Everything but the request itself runs on your machine.'],
  ['Open source', 'MIT licensed, built in Rust in the open on GitHub.'],
];

export default function Home(): ReactNode {
  return (
    <Layout
      title="A native API client for requests kept as files"
      description="Mercury is a native desktop API client. Requests are plain JSON files in a folder you keep in git. Opens in 0.3 seconds, no account, no telemetry.">
      <main className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.heroText}>
            <h1>Send HTTP requests from plain files in your repo</h1>
            <p>
              Mercury is a native desktop API client. Each request is a JSON file in a folder
              you already keep in git, environments are <code>.env</code> files, and the app
              opens in a third of a second.
            </p>
            <div className={styles.actions}>
              <Link className={styles.primary} to={RELEASES}>
                Download for free
              </Link>
              <Link className={styles.secondary} to="/docs/getting-started">
                Read the docs
              </Link>
            </div>
          </div>
          <figure className={styles.shot}>
            <img
              src={useBaseUrl('/img/screenshot.png')}
              alt="Mercury with a folder of requests in the sidebar, a GET request in the editor and its JSON response"
              width={2560}
              height={1600}
            />
            <figcaption>
              <Keys keys={['⌘', '↵']} /> sends <span className={styles.dot}>·</span>
              <Keys keys={['⌘', 'K']} /> finds any request or command
            </figcaption>
          </figure>
        </section>

        <section className={styles.facts}>
          {FACTS.map(([value, label]) => (
            <div key={value} className={styles.fact}>
              <span className={styles.factValue}>{value}</span>
              <span className={styles.factLabel}>{label}</span>
            </div>
          ))}
          <p className={styles.factNote}>
            Measured on an M-series MacBook, median of three warm launches.{' '}
            <Link to="https://github.com/Harry-kp/mercury#how-it-compares">How it was measured</Link>
          </p>
        </section>

        <section className={styles.files}>
          <div className={styles.filesText}>
            <h2>A request is a file you can read</h2>
            <p>
              A workspace is a folder, subfolders are collections, and every <code>.json</code>{' '}
              file is one request. Grep it, diff it, review it in a pull request. Edit one in your
              editor and Mercury picks up the change while it is open.
            </p>
            <pre className={styles.tree}>
              {'api/\n├── .env.dev\n├── .env.production\n├── users/\n│   ├── '}
              <span className={styles.current}>create-user.json</span>
              {'\n│   └── list-users.json\n└── health.json'}
            </pre>
          </div>
          <pre className={styles.file}>
            <span className={styles.fileName}>users/create-user.json</span>
            {'{\n  '}
            <span className={styles.k}>"method"</span>: <span className={styles.post}>"POST"</span>
            {',\n  '}
            <span className={styles.k}>"url"</span>: "<span className={styles.v}>{'{{BASE_URL}}'}</span>/users"
            {',\n  '}
            <span className={styles.k}>"headers"</span>
            {': {\n    '}
            <span className={styles.k}>"Authorization"</span>: "Bearer <span className={styles.v}>{'{{TOKEN}}'}</span>"
            {',\n    '}
            <span className={styles.k}>"Content-Type"</span>: "application/json"
            {'\n  },\n  '}
            <span className={styles.k}>"body"</span>: "{'{\\"name\\": \\"Ada\\"}'}"
            {'\n}'}
          </pre>
        </section>

        <section className={styles.without}>
          <h2>What Mercury leaves out</h2>
          <dl>
            {NOT_HERE.map(([term, detail]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.download}>
          <h2>Install</h2>
          <div className={styles.installs}>
            <div>
              <h3>macOS</h3>
              <p>Universal build for Apple Silicon and Intel, through Homebrew.</p>
              <CodeBlock language="bash">
                {'brew trust --cask harry-kp/tap/mercury\nbrew install --cask harry-kp/tap/mercury'}
              </CodeBlock>
            </div>
            <div>
              <h3>Linux</h3>
              <p>x64 and ARM64. The installer puts <code>mercury</code> in <code>~/.cargo/bin</code>.</p>
              <CodeBlock language="bash">
                {"curl --proto '=https' --tlsv1.2 -LsSf https://github.com/Harry-kp/mercury/releases/latest/download/mercury-installer.sh | sh"}
              </CodeBlock>
            </div>
            <div>
              <h3>Windows</h3>
              <p>x64, from PowerShell.</p>
              <CodeBlock language="powershell">
                {'irm https://github.com/Harry-kp/mercury/releases/latest/download/mercury-installer.ps1 | iex'}
              </CodeBlock>
            </div>
          </div>
          <p className={styles.downloadNote}>
            Mercury isn't signed by Apple or Microsoft, so the first launch shows a warning.{' '}
            <Link to="/docs/getting-started">What your OS says and how to open it</Link>. Every
            build is also on <Link to={RELEASES}>GitHub Releases</Link>.
          </p>
        </section>
      </main>
    </Layout>
  );
}
