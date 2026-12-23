<script>
	// One stop button for the whole site, cut from the same cloth as the arrows beside the painting.
	/** @type {{ label: string, onclick: () => void, bare?: boolean, start?: boolean }} */
	let { label, onclick, bare = false, start = false } = $props();
</script>

<button class="sound" class:bare {onclick} aria-label={label} title={bare ? label : undefined}>
	<span class="round" class:sounding={!start} aria-hidden="true">
		<svg viewBox="0 0 24 24"><path d={start ? 'M8 5.5v13l11-6.5z' : 'M6.5 6.5h11v11h-11z'} /></svg>
	</span>
	{#if !bare}<b>{label}</b>{/if}
</button>

<style>
	.sound { display: inline-flex; align-items: center; border-radius: 2rem; background: var(--milk); box-shadow: inset 0 0 0 2px var(--sindoor); transition: background 0.15s; }
	.sound:hover, .sound:hover .round { background: var(--haldi); }
	.bare { background: none; box-shadow: none; }
	.bare:hover { background: none; }
	b { font: 1.25rem/1.2 var(--display); padding: 0.15em 1.1em 0 0.55em; }
	.round { flex: none; position: relative; }
	svg { width: 1.6rem; fill: var(--lac); stroke: var(--lac); stroke-width: 2; stroke-linejoin: round; }
	/* Rings spread from it for as long as something is sounding. */
	.sounding::after { content: ''; position: absolute; inset: -2px; border-radius: 50%; border: 2px solid var(--sindoor); animation: ring 2.4s ease-out infinite; pointer-events: none; }
	@keyframes ring { from { scale: 1; opacity: 0.8; } 75%, to { scale: 1.45; opacity: 0; } }
</style>
