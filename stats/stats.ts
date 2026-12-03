namespace $ {

	export function $bog_bazabench_stats( values: readonly number[] ) {
		const sorted = [ ... values ].sort( ( a, b )=> a - b )
		const at = ( share: number ): number | null => sorted[ Math.min( sorted.length - 1, Math.floor( sorted.length * share ) ) ] ?? null
		return { count: sorted.length, median: at( .5 ), p95: at( .95 ), max: at( 1 ) }
	}

}
