namespace $ {

	export type $bog_bazabench_limit_snap = {
		at: number
		cpu_usec: number
		memory: number
		cores: number
		ram_kb: number
	}

	export type $bog_bazabench_limit_gen_step = {
		step: number
		agents: number
		from: number
		to: number
		written: number
		far_expected?: number
		hops: Record< string, { delivered: number, sketch: $bog_bazabench_limit_sketch } >
		kinds?: Record< string, { written: number, delivered: number, sketch: $bog_bazabench_limit_sketch } >
		gen_cpu: number
	}

	export type $bog_bazabench_limit_master_cpu = {
		cores_used: number
		share: number
		memory_mb: number
		cores: number
		ram_gb: number
	}

	export type $bog_bazabench_limit_step = ReturnType< typeof $bog_bazabench_limit_merge_step >

	const round = ( value: number, digits = 0 )=> Math.round( value * 10 ** digits ) / 10 ** digits

	export function $bog_bazabench_limit_merge_cpu( snaps: readonly $bog_bazabench_limit_snap[], from: number, to: number ): $bog_bazabench_limit_master_cpu | null {

		const sorted = [ ... snaps ].sort( ( a, b )=> a.at - b.at )
		const begin = sorted.find( one => one.at >= from - 2000 )
		const end = [ ... sorted ].reverse().find( one => one.at <= to + 2000 )
		if( !begin || !end || end.at - begin.at < ( to - from ) / 2 ) return null

		const cores_used = ( end.cpu_usec - begin.cpu_usec ) / ( end.at - begin.at ) / 1000
		return {
			cores_used: round( cores_used, 2 ),
			share: round( cores_used / ( end.cores || 1 ), 2 ),
			memory_mb: round( end.memory / 2 ** 20 ),
			cores: end.cores,
			ram_gb: round( end.ram_kb / 2 ** 20, 1 ),
		}
	}

	export function $bog_bazabench_limit_merge_step(
		lines: readonly $bog_bazabench_limit_gen_step[],
		snaps: Record< string, readonly $bog_bazabench_limit_snap[] >,
		options: { masters: number, slo: number, cpu: number, root: string },
	) {

		const from = Math.max( ... lines.map( one => one.from ) )
		const to = Math.min( ... lines.map( one => one.to ) )
		const seconds = Math.max( 1, to - from ) / 1000

		const keys = [ ... new Set( lines.flatMap( one => Object.keys( one.hops ) ) ) ].sort( ( a, b )=> Number( a ) - Number( b ) )
		const hops = Object.fromEntries( keys.map( key => {
			const sketch = $bog_bazabench_limit_sketch_merge( lines.flatMap( one => one.hops[ key ] ? [ one.hops[ key ].sketch ] : [] ) )
			const delivered = lines.reduce( ( sum, one )=> sum + ( one.hops[ key ]?.delivered ?? 0 ), 0 )
			return [ key, {
				rate: round( delivered / seconds, 1 ),
				median: $bog_bazabench_limit_sketch_at( sketch, .5 ),
				p95: $bog_bazabench_limit_sketch_at( sketch, .95 ),
				sketch,
			} ]
		} ) )

		const all = $bog_bazabench_limit_sketch_merge( Object.values( hops ).map( one => one.sketch ) )
		const written = lines.reduce( ( sum, one )=> sum + one.written, 0 ) / seconds
		const near = hops[ '0' ]?.rate ?? 0
		const far = keys.filter( key => key !== '0' ).reduce( ( sum, key )=> sum + hops[ key ].rate, 0 )
		const far_expected = lines.reduce( ( sum, one )=> sum + ( one.far_expected ?? one.written ), 0 ) / seconds
		const passed = options.masters > 1 && far_expected ? Math.min( near, far / far_expected * written ) : near

		const cpu = Object.fromEntries( Object.entries( snaps ).flatMap( ([ host, list ])=> {
			const one = $bog_bazabench_limit_merge_cpu( list, from, to )
			return one ? [[ host, one ]] : []
		} ) )
		const shares = Object.entries( cpu ).sort( ( a, b )=> b[1].share - a[1].share )
		const cpu_max = shares[0]?.[1].share ?? null
		const gen_cpu = Math.max( ... lines.map( one => one.gen_cpu ) )

		const names = [ ... new Set( lines.flatMap( one => Object.keys( one.kinds ?? {} ) ) ) ]
		const kinds = Object.fromEntries( names.map( name => {
			const sketch = $bog_bazabench_limit_sketch_merge( lines.flatMap( one => one.kinds?.[ name ] ? [ one.kinds[ name ].sketch ] : [] ) )
			return [ name, {
				written: round( lines.reduce( ( sum, one )=> sum + ( one.kinds?.[ name ]?.written ?? 0 ), 0 ) / seconds, 1 ),
				delivered: round( lines.reduce( ( sum, one )=> sum + ( one.kinds?.[ name ]?.delivered ?? 0 ), 0 ) / seconds, 1 ),
				median: $bog_bazabench_limit_sketch_at( sketch, .5 ),
				p95: $bog_bazabench_limit_sketch_at( sketch, .95 ),
				max: $bog_bazabench_limit_sketch_at( sketch, 1 ),
			} ]
		} ) )

		const latency = {
			median: $bog_bazabench_limit_sketch_at( all, .5 ),
			p95: $bog_bazabench_limit_sketch_at( all, .95 ),
			max: $bog_bazabench_limit_sketch_at( all, 1 ),
		}

		const verdict = latency.p95 === null ? 'none'
			: latency.p95 > options.slo ? 'slow'
			: ( cpu_max ?? 0 ) >= options.cpu ? 'cpu'
			: gen_cpu >= .9 ? 'gen'
			: passed < written * .8 ? 'behind'
			: 'ok'

		return {
			step: lines[0].step,
			agents: lines[0].agents,
			masters: options.masters,
			gens: lines.length,
			from,
			to,
			written: round( written, 1 ),
			passed: round( passed, 1 ),
			latency,
			hops: Object.fromEntries( Object.entries( hops ).map( ([ key, { sketch, ... rest } ])=> [ key, rest ] ) ),
			kinds,
			cpu,
			cpu_max,
			busiest: shares[0]?.[0] ?? null,
			root_share: cpu[ options.root ]?.share ?? null,
			gen_cpu,
			verdict,
		}
	}

	export function $bog_bazabench_limit_merge(
		gens: readonly ( readonly $bog_bazabench_limit_gen_step[] )[],
		snaps: Record< string, readonly $bog_bazabench_limit_snap[] >,
		options: { masters: number, slo: number, cpu: number, root: string },
	) {
		const steps = [] as $bog_bazabench_limit_step[]
		for( let index = 0; ; ++ index ) {
			const lines = gens.map( list => list.find( one => one.step === index ) )
			if( !lines.length || lines.some( one => !one ) ) return steps
			steps.push( $bog_bazabench_limit_merge_step( lines as $bog_bazabench_limit_gen_step[], snaps, options ) )
		}
	}

	export function $bog_bazabench_limit_hop_ms( step: $bog_bazabench_limit_step ) {
		const points = Object.entries( step.hops ).flatMap( ([ key, one ])=> one.median === null ? [] : [[ Number( key ), one.median ]] )
		if( new Set( points.map( ([ hops ])=> hops ) ).size < 2 ) return null
		const mean = ( list: number[] )=> list.reduce( ( a, b )=> a + b, 0 ) / list.length
		const x = mean( points.map( one => one[0] ) )
		const y = mean( points.map( one => one[1] ) )
		const top = points.reduce( ( sum, [ a, b ])=> sum + ( a - x ) * ( b - y ), 0 )
		const bottom = points.reduce( ( sum, [ a ])=> sum + ( a - x ) ** 2, 0 )
		return round( top / bottom )
	}

	export function $bog_bazabench_limit_capacity( steps: readonly $bog_bazabench_limit_step[], root: string ) {

		const ok = steps.filter( one => one.verdict === 'ok' )
		const best = ok.reduce< $bog_bazabench_limit_step | null >( ( top, one )=> !top || one.passed > top.passed ? one : top, null )
		const limit = steps.find( one => one.verdict !== 'ok' && ( !best || one.step > best.step ) ) ?? null
		const masters = steps[0]?.masters ?? 0

		const used = ( step: $bog_bazabench_limit_step | null )=> step ? Object.values( step.cpu ).reduce( ( sum, one )=> sum + one.cores_used, 0 ) : 0
		const leaf = ( step: $bog_bazabench_limit_step | null )=> {
			const list = Object.entries( step?.cpu ?? {} ).filter( ([ host ])=> host !== root ).map( ([ , one ])=> one.share )
			return list.length ? Math.max( ... list ) : null
		}
		const size = steps.flatMap( one => Object.values( one.cpu ) )[0] ?? null
		const hop = steps.find( one => $bog_bazabench_limit_hop_ms( one ) !== null ) ?? null

		return {
			masters,
			capacity: best?.passed ?? 0,
			per_master: best ? round( best.passed / masters ) : 0,
			agents: best?.agents ?? null,
			p95: best?.latency.p95 ?? null,
			cpu_per_1000: best && best.passed && Object.keys( best.cpu ).length ? round( used( best ) / best.passed * 1000, 2 ) : null,
			root_share: best?.root_share ?? null,
			leaf_share: leaf( best ),
			reason: limit?.verdict ?? 'top',
			limit_agents: limit?.agents ?? null,
			limit_written: limit?.written ?? null,
			limit_p95: limit?.latency.p95 ?? null,
			limit_root_share: limit?.root_share ?? null,
			limit_leaf_share: leaf( limit ),
			bottleneck: ( limit ?? best )?.busiest ?? null,
			hop_ms: hop ? $bog_bazabench_limit_hop_ms( hop ) : null,
			cores: size?.cores ?? null,
			ram_gb: size?.ram_gb ?? null,
		}
	}

}
