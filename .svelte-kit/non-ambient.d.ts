
// this file is generated — do not edit it


declare module "svelte/elements" {
	export interface HTMLAttributes<T> {
		'data-sveltekit-keepfocus'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-noscroll'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-preload-code'?:
			| true
			| ''
			| 'eager'
			| 'viewport'
			| 'hover'
			| 'tap'
			| 'off'
			| undefined
			| null;
		'data-sveltekit-preload-data'?: true | '' | 'hover' | 'tap' | 'off' | undefined | null;
		'data-sveltekit-reload'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-replacestate'?: true | '' | 'off' | undefined | null;
	}
}

export {};


declare module "$app/types" {
	type MatcherParam<M> = M extends (param : string) => param is (infer U extends string) ? U : string;

	export interface AppTypes {
		RouteId(): "/" | "/nastavitve" | "/posvetovanja" | "/posvetovanja/[id]" | "/zakoni";
		RouteParams(): {
			"/posvetovanja/[id]": { id: string }
		};
		LayoutParams(): {
			"/": { id?: string };
			"/nastavitve": Record<string, never>;
			"/posvetovanja": { id?: string };
			"/posvetovanja/[id]": { id: string };
			"/zakoni": Record<string, never>
		};
		Pathname(): "/" | "/nastavitve" | "/posvetovanja" | `/posvetovanja/${string}` & {} | "/zakoni";
		ResolvedPathname(): `${"" | `/${string}`}${ReturnType<AppTypes['Pathname']>}`;
		Asset(): "/manifest.json" | "/sw.js" | string & {};
	}
}