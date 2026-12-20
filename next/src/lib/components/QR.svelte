<script>
	import QRCode from 'qrcode';
	/** @type {{ text: string, size?: number }} */
	let { text, size = 132 } = $props();
	let svg = $state('');
	$effect(() => {
		// always dark-on-light: inverted codes confuse many phone scanners
		QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#1b130b', light: '#fbf5e9' }, errorCorrectionLevel: 'M' }).then((s) => (svg = s));
	});
</script>

<div class="qr" style="width:{size}px;height:{size}px" role="img" aria-label="QR code linking to {text}">{@html svg}</div>

<style>
	.qr { padding: 8px; background: #fbf5e9; border: 1px solid var(--line); border-radius: 8px; }
	.qr :global(svg) { width: 100%; height: 100%; }
</style>
