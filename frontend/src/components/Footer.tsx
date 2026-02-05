export function Footer() {
  return (
    <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <svg width="20" height="20" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2" className="text-neutral-900 dark:text-white" />
                <circle cx="16" cy="10" r="3" fill="currentColor" className="text-neutral-900 dark:text-white" />
                <circle cx="10" cy="20" r="3" fill="currentColor" className="text-neutral-900 dark:text-white" />
                <circle cx="22" cy="20" r="3" fill="currentColor" className="text-neutral-900 dark:text-white" />
                <line x1="16" y1="13" x2="10" y2="17" stroke="currentColor" strokeWidth="1.5" className="text-neutral-900 dark:text-white" />
                <line x1="16" y1="13" x2="22" y2="17" stroke="currentColor" strokeWidth="1.5" className="text-neutral-900 dark:text-white" />
                <line x1="10" y1="20" x2="22" y2="20" stroke="currentColor" strokeWidth="1.5" className="text-neutral-900 dark:text-white" />
              </svg>
              <span className="text-base font-semibold text-neutral-900 dark:text-white">Cognigraph</span>
            </div>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Inference-first graph memory for enterprises. Detect conflicts, trace decisions, audit reasoning.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-medium text-neutral-900 dark:text-white mb-3">Product</h4>
            <ul className="space-y-2 text-sm text-neutral-500 dark:text-neutral-400">
              <li><a href="/dashboard" className="hover:text-neutral-900 dark:hover:text-white transition-colors">Dashboard</a></li>
              <li><a href="/ingest" className="hover:text-neutral-900 dark:hover:text-white transition-colors">Knowledge Ingest</a></li>
              <li><a href="/diff" className="hover:text-neutral-900 dark:hover:text-white transition-colors">Temporal Diff</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-medium text-neutral-900 dark:text-white mb-3">Resources</h4>
            <ul className="space-y-2 text-sm text-neutral-500 dark:text-neutral-400">
              <li><a href="/about" className="hover:text-neutral-900 dark:hover:text-white transition-colors">About</a></li>
              <li><span className="cursor-default">API Docs</span></li>
              <li><span className="cursor-default">Changelog</span></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-medium text-neutral-900 dark:text-white mb-3">Company</h4>
            <ul className="space-y-2 text-sm text-neutral-500 dark:text-neutral-400">
              <li><span className="cursor-default">Privacy</span></li>
              <li><span className="cursor-default">Terms</span></li>
              <li><span className="cursor-default">Contact</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-neutral-400 dark:text-neutral-500">
            2026 Cognigraph. All rights reserved.
          </p>
          <p className="text-xs text-neutral-400 dark:text-neutral-500">
            Built for enterprise-grade AI reasoning.
          </p>
        </div>
      </div>
    </footer>
  );
}
