<script>
	// The language button of the original site.
	import { TONGUES, speak, t, tongue } from './tongue.svelte.js';
	let open = $state(false);
	/** @type {HTMLElement} */
	let box;
	/** @type {HTMLButtonElement} */
	let button;
</script>

<svelte:window
	onpointerdown={(e) => { if (open && !box.contains(/** @type {Node} */ (e.target))) open = false; }}
	onkeydown={(e) => { if (open && e.key === 'Escape') { open = false; button.focus(); } }}
/>

<div class="tongue" bind:this={box} onfocusout={(e) => { if (e.relatedTarget && !box.contains(/** @type {Node} */ (e.relatedTarget))) open = false; }}>
	<button class="round" bind:this={button} onclick={() => (open = !open)} aria-expanded={open} aria-label={t('Language')} title={t('Language')}>
		<span aria-hidden="true">अ<i>A</i></span>
	</button>
	{#if open}
		<ul>
			{#each TONGUES as [code, name]}
				<li><button lang={code} aria-pressed={code === tongue.code} onclick={() => { speak(code); open = false; button.focus(); }}>{name}</button></li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.tongue { position: relative; width: 2.75rem; }
	.round span { font: 1.3rem/1 'Tiro Devanagari Hindi', serif; translate: 0 0.05em; white-space: nowrap; }
	i { font: 0.95rem/1 'Tiro Devanagari Hindi', serif; margin-left: 0.05em; color: var(--lac); }
	ul { position: absolute; right: 0; top: calc(100% + 0.4rem); margin: 0; padding: 0.35rem; list-style: none; width: max-content; max-height: 70dvh; overflow: auto; background: var(--milk); border: 2px solid var(--sindoor); box-shadow: 0 0.5rem 1.5rem rgb(30 15 0 / 0.35); }
	li button { width: 100%; min-height: 2.5rem; padding: 0.2rem 1.5rem 0.2rem 0.8rem; text-align: left; font: 1.125rem/1.3 var(--text); }
	li button:hover { background: #f3e2ae; }
	li button[aria-pressed='true'] { background: var(--haldi); }
	li button:focus-visible { outline-offset: -3px; box-shadow: none; }
	:global(.upward) ul { top: auto; bottom: calc(100% + 0.4rem); }
</style>
