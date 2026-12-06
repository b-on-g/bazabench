namespace $ {

	const range = ( from: number, to: number )=> Array.from( { length: to - from + 1 }, ( _, index )=> from + index )

	$mol_test({

		'sketch keeps percentiles of values'() {
			const sketch = $bog_bazabench_limit_sketch( range( 1, 1000 ).reverse() )
			$mol_assert_equal( sketch.count, 1000 )
			$mol_assert_equal( $bog_bazabench_limit_sketch_at( sketch, 0 ), 1 )
			$mol_assert_equal( $bog_bazabench_limit_sketch_at( sketch, .5 ), 500 )
			$mol_assert_equal( $bog_bazabench_limit_sketch_at( sketch, .95 ), 950 )
			$mol_assert_equal( $bog_bazabench_limit_sketch_at( sketch, 1 ), 1000 )
		},

		'empty sketch has no percentiles'() {
			const sketch = $bog_bazabench_limit_sketch( [] )
			$mol_assert_equal( sketch, { count: 0, q: [] } )
			$mol_assert_equal( $bog_bazabench_limit_sketch_at( sketch, .95 ), null )
		},

		'merge weights sketches by count'() {
			const fast = $bog_bazabench_limit_sketch( Array.from( { length: 900 }, ()=> 10 ) )
			const slow = $bog_bazabench_limit_sketch( Array.from( { length: 100 }, ()=> 2000 ) )
			const both = $bog_bazabench_limit_sketch_merge([ fast, slow, $bog_bazabench_limit_sketch( [] ) ])
			$mol_assert_equal( both.count, 1000 )
			$mol_assert_equal( $bog_bazabench_limit_sketch_at( both, .5 ), 10 )
			$mol_assert_equal( $bog_bazabench_limit_sketch_at( both, .95 ), 2000 )
		},

	})

}
