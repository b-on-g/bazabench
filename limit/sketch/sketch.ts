namespace $ {

	export type $bog_bazabench_limit_sketch = {
		count: number
		q: readonly number[]
	}

	const points = 101

	function pick( sorted: readonly { value: number, weight: number }[] ) {

		const total = sorted.reduce( ( sum, one )=> sum + one.weight, 0 )
		if( !total ) return []

		const q = [] as number[]
		let passed = 0
		let at = 0
		for( let index = 0; index < points; ++ index ) {
			const need = total * index / ( points - 1 )
			while( at < sorted.length - 1 && passed + sorted[ at ].weight < need ) passed += sorted[ at ++ ].weight
			q.push( Math.round( sorted[ at ].value ) )
		}
		return q
	}

	export function $bog_bazabench_limit_sketch( values: readonly number[] ): $bog_bazabench_limit_sketch {
		const sorted = [ ... values ].sort( ( a, b )=> a - b ).map( value => ({ value, weight: 1 }) )
		return { count: values.length, q: pick( sorted ) }
	}

	export function $bog_bazabench_limit_sketch_merge( list: readonly $bog_bazabench_limit_sketch[] ): $bog_bazabench_limit_sketch {
		const sorted = list
			.filter( one => one.count && one.q.length )
			.flatMap( one => one.q.map( value => ({ value, weight: one.count / one.q.length }) ) )
			.sort( ( a, b )=> a.value - b.value )
		return { count: list.reduce( ( sum, one )=> sum + one.count, 0 ), q: pick( sorted ) }
	}

	export function $bog_bazabench_limit_sketch_at( sketch: $bog_bazabench_limit_sketch, share: number ) {
		if( share < 0 || share > 1 ) $mol_fail( new Error( `Доля ${ share } вне 0…1` ) )
		if( !sketch.q.length ) return null
		return sketch.q[ Math.round( share * ( sketch.q.length - 1 ) ) ]
	}

}
