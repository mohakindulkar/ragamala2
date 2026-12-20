<script>
	import { media } from '$lib/audio/player.svelte.js';

	/** @type {{ raga: any, alive?: boolean, thumb?: boolean, arch?: boolean, transition?: boolean, eager?: boolean }} */
	let { raga, alive = false, thumb = false, arch = false, transition = true, eager = false } = $props();

	/** @type {HTMLVideoElement | undefined} */
	let video = $state();
	let ready = $state(false);

	$effect(() => {
		if (!video) return;
		if (alive) video.play().catch(() => {});
		else video.pause();
	});
</script>

<figure class="folio" class:arch class:thumb style={transition ? `view-transition-name: folio-${raga.id}` : ''}>
	<div class="mount">
		<div class="window">
			<img
				src={media(`${thumb ? 'thumb' : 'img'}/${raga.painting}.webp`)}
				alt={raga.caption}
				loading={eager ? 'eager' : 'lazy'}
				fetchpriority={eager ? 'high' : 'auto'}
				width="1000"
				height="1500"
			/>
			{#if !thumb}
				<video
					bind:this={video}
					class:on={alive && ready}
					src={media(`video/${raga.painting}.mp4`)}
					muted
					loop
					playsinline
					preload="none"
					oncanplay={() => (ready = true)}
					aria-hidden="true"
				></video>
			{/if}
		</div>
	</div>
</figure>

<style>
	.folio { margin: 0; position: relative; }
	/* the album mount: cream wasli, gold-flecked margin, and double hashiya rules */
	.mount {
		position: relative;
		padding: clamp(10px, 2.2vw, 26px);
		background:
			radial-gradient(circle at 20% 30%, rgb(201 162 74 / 0.5) 0 1px, transparent 1.5px) 0 0 / 23px 29px,
			radial-gradient(circle at 70% 60%, rgb(201 162 74 / 0.4) 0 0.8px, transparent 1.2px) 0 0 / 17px 19px,
			linear-gradient(160deg, #f6ecd6, #efe0bf);
		box-shadow:
			0 1px 0 rgb(255 255 255 / 0.6) inset,
			0 30px 60px -30px rgb(40 20 0 / 0.55),
			0 8px 18px -10px rgb(40 20 0 / 0.35);
		border-radius: 2px;
	}
	.mount::before {
		content: '';
		position: absolute;
		inset: clamp(4px, 0.9vw, 10px);
		border: 1px solid var(--vermilion);
		outline: 1px solid rgb(29 39 71 / 0.55);
		outline-offset: 3px;
		pointer-events: none;
	}
	.window { position: relative; overflow: hidden; aspect-ratio: 2 / 3; background: #d8c8a6; }
	.window img, .window video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
	video { opacity: 0; transition: opacity 1.4s var(--ease); }
	video.on { opacity: 1; }

	.thumb .mount { padding: 7px; }
	.thumb .mount::before { inset: 3px; outline-offset: 2px; }

	/* jharokha arch window */
	.arch .window {
		border-radius: 50% 50% 0 0 / 22% 22% 0 0;
	}
	.arch .mount { border-radius: 50% 50% 2px 2px / 24% 24% 2px 2px; }
	.arch .mount::before { border-radius: 50% 50% 0 0 / 23% 23% 0 0; }
</style>
