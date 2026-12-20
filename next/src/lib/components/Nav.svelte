<script>
	import { base } from '$app/paths';
	import { page } from '$app/state';

	const links = [
		{ href: '/', label: 'Now', deva: 'अब' },
		{ href: '/album/', label: 'Album', deva: 'चित्र' },
		{ href: '/garland/', label: 'Garland', deva: 'माला' },
		{ href: '/seasons/', label: 'Seasons', deva: 'ऋतु' },
		{ href: '/baithak/', label: 'Baithak', deva: 'बैठक' },
		{ href: '/lens/', label: 'Lens', deva: 'दृष्टि' }
	];
	const path = $derived(page.url.pathname.replace(base, '') || '/');
	const active = (href) => (href === '/' ? path === '/' : path.startsWith(href) || (href === '/album/' && path.startsWith('/raga/')));
</script>

<header class="nav">
	<div class="inner wrap">
		<a class="mark" href="{base}/" aria-label="Rāgamālā home">
			<svg viewBox="0 0 40 40" aria-hidden="true">
				<circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="1.4" />
				{#each Array(12) as _, i}
					<circle cx={20 + 17 * Math.cos((i / 12) * Math.PI * 2)} cy={20 + 17 * Math.sin((i / 12) * Math.PI * 2)} r={i % 2 ? 1.6 : 2.6} fill="currentColor" />
				{/each}
				<circle cx="20" cy="20" r="5" fill="var(--accent)" />
			</svg>
			<span class="word">Rāgamālā</span>
		</a>
		<nav aria-label="Primary">
			<ul>
				{#each links as l}
					<li>
						<a href="{base}{l.href}" aria-current={active(l.href) ? 'page' : undefined}>
							<span class="d deva" aria-hidden="true">{l.deva}</span>
							<span>{l.label}</span>
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	</div>
</header>

<style>
	.nav {
		position: sticky;
		top: 0;
		z-index: 50;
		backdrop-filter: blur(12px) saturate(1.2);
		-webkit-backdrop-filter: blur(12px) saturate(1.2);
		background: color-mix(in oklab, var(--bg) 78%, transparent);
		border-bottom: 1px solid var(--line);
		view-transition-name: nav;
	}
	.inner { display: flex; align-items: center; justify-content: space-between; gap: 1rem; height: 64px; }
	.mark { display: flex; align-items: center; gap: 0.6rem; text-decoration: none; color: var(--ink); }
	.mark svg { width: 34px; height: 34px; color: var(--accent); transition: transform 1.2s var(--ease); }
	.mark:hover svg { transform: rotate(60deg); }
	.word { font-family: var(--display); font-size: 1.45rem; letter-spacing: 0.01em; padding-top: 0.15em; }
	ul { display: flex; gap: 0.2rem; list-style: none; margin: 0; padding: 0; }
	nav a {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-decoration: none;
		padding: 0.25rem 0.75rem;
		font-size: var(--step--1);
		letter-spacing: 0.08em;
		color: var(--muted);
		border-radius: 999px;
		transition: color 0.2s;
		line-height: 1.2;
	}
	nav a .d { font-size: 0.72rem; opacity: 0; transform: translateY(4px); transition: 0.25s var(--ease); height: 0.9rem; letter-spacing: 0; }
	nav a:hover { color: var(--ink); }
	nav a:hover .d, nav a[aria-current='page'] .d { opacity: 1; transform: none; color: var(--accent); }
	nav a[aria-current='page'] { color: var(--ink); }
	nav a[aria-current='page']::after {
		content: '';
		position: absolute;
		bottom: -2px;
		left: 50%;
		width: 5px;
		height: 5px;
		background: var(--accent);
		transform: translateX(-50%) rotate(45deg);
	}
	@media (max-width: 820px) {
		.inner { height: auto; flex-direction: column; align-items: stretch; gap: 0; padding-top: 0.5rem; }
		.mark { justify-content: center; }
		nav { overflow-x: auto; scrollbar-width: none; margin-inline: -1.25rem; }
		ul { padding: 0.25rem 0.75rem 0.5rem; justify-content: space-between; min-width: max-content; width: 100%; gap: 0; }
		nav a { padding: 0.2rem 0.4rem; font-size: 0.76rem; letter-spacing: 0.03em; }
		nav a .d { opacity: 1; transform: none; }
	}
</style>
