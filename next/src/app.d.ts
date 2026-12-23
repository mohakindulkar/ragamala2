declare global {
	namespace App {
		interface PageState {
			/** The family tree is unrolled over the music room. */
			family?: boolean;
			/** The painting is open full screen. */
			zoom?: boolean;
		}
	}
}

export {};
