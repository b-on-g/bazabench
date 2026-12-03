namespace $ {

	$mol_test({

		'median, p95 and max of unsorted values'() {
			const values = Array.from( { length: 100 }, ( _, index )=> 100 - index )
			$mol_assert_equal( $bog_bazabench_stats( values ), { count: 100, median: 51, p95: 96, max: 100 } )
		},

		'single value'() {
			$mol_assert_equal( $bog_bazabench_stats([ 7 ]), { count: 1, median: 7, p95: 7, max: 7 } )
		},

		'no values'() {
			$mol_assert_equal( $bog_bazabench_stats([]), { count: 0, median: null, p95: null, max: null } )
		},

	})

}
